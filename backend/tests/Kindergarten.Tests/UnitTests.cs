using Kindergarten.Application.Common;
using Kindergarten.Application.Media;
using Kindergarten.Application.Modules;
using Kindergarten.Domain.Entities;
using Kindergarten.Domain.Enums;
using Kindergarten.Domain.Rules;

namespace Kindergarten.Tests;

public class MediaRulesTests
{
    private static readonly DateOnly Today = new(2030, 6, 1);

    private static MediaConsent Consent(ConsentScope scope = ConsentScope.PublicWebsite, int expiresInDays = 10, bool revoked = false) => new()
    {
        Scope = scope, GrantedOn = Today.AddDays(-30), ExpiresOn = Today.AddDays(expiresInDays),
        RevokedAt = revoked ? DateTime.UtcNow : null,
    };

    private static MediaAsset Asset(bool children, ApprovalStatus status, params MediaConsent[] consents) => new()
    {
        ContainsChildren = children, ApprovalStatus = status,
        Consents = consents.Select(c => new MediaAssetConsent { MediaConsent = c }).ToList(),
    };

    [Fact]
    public void NewAssetsAreAssumedToShowChildrenAndAreNotCleared()
    {
        var asset = new MediaAsset();
        Assert.True(asset.ContainsChildren);
        Assert.False(MediaRules.IsCleared(asset, Today));
    }

    [Fact]
    public void ApprovalAloneIsNotEnoughWhenChildrenAreShown() =>
        Assert.False(MediaRules.IsCleared(Asset(true, ApprovalStatus.Approved), Today));

    [Fact]
    public void ValidConsentAndApprovalClear() =>
        Assert.True(MediaRules.IsCleared(Asset(true, ApprovalStatus.Approved, Consent()), Today));

    [Fact]
    public void ConsentDoesNotReplaceApproval() =>
        Assert.False(MediaRules.IsCleared(Asset(true, ApprovalStatus.Pending, Consent()), Today));

    [Theory]
    [InlineData(ConsentScope.PrivateOnly, 10, false)]
    [InlineData(ConsentScope.PublicWebsite, -1, false)]
    [InlineData(ConsentScope.PublicWebsite, 10, true)]
    public void OneInvalidConsentBlocksThePhoto(ConsentScope scope, int days, bool revoked) =>
        Assert.False(MediaRules.IsCleared(Asset(true, ApprovalStatus.Approved, Consent(), Consent(scope, days, revoked)), Today));

    [Fact]
    public void PictureWithoutChildrenNeedsOnlyApproval() =>
        Assert.True(MediaRules.IsCleared(Asset(false, ApprovalStatus.Approved), Today));
}

public class RulesTests
{
    [Theory]
    [InlineData("Grupa Albinuțelor", "grupa-albinutelor")]
    [InlineData("  Țări & Șosete! ", "tari-sosete")]
    [InlineData("???", "pagina")]
    public void SlugIsUrlSafe(string input, string expected) => Assert.Equal(expected, Slug.From(input));

    [Theory]
    [InlineData("https://www.youtube.com/watch?v=dQw4w9WgXcQ", true)]
    [InlineData("https://youtu.be/dQw4w9WgXcQ", true)]
    [InlineData("https://vimeo.com/123456789", true)]
    [InlineData("http://youtu.be/dQw4w9WgXcQ", false)]
    [InlineData("https://evil.example/youtube.com/watch?v=dQw4w9WgXcQ", false)]
    [InlineData("javascript:alert(1)", false)]
    public void OnlyKnownVideoLinksAreAccepted(string url, bool expected) => Assert.Equal(expected, ExternalVideo.TryParse(url, out _, out _));

    [Fact]
    public void EditorsNeverGetPublishOrUserPermissions()
    {
        var granted = Permissions.For([Roles.Editor], [Permissions.Groups, Permissions.Publish, Permissions.Users]);
        Assert.Equal([Permissions.Groups], granted);
        Assert.DoesNotContain(Permissions.Users, Permissions.For([Roles.Admin], []));
        Assert.Contains(Permissions.Users, Permissions.For([Roles.SuperAdmin], []));
        Assert.Empty(Permissions.For([], [Permissions.Groups]));
    }

    [Fact]
    public void HtmlSanitizerRemovesActiveContent()
    {
        var clean = Html.Sanitize("<p onclick=\"x()\">Salut<script>alert(1)</script><img src=x onerror=y><a href=\"javascript:z()\">a</a></p>");
        Assert.DoesNotContain("script", clean);
        Assert.DoesNotContain("onclick", clean);
        Assert.DoesNotContain("<img", clean);
        Assert.DoesNotContain("javascript", clean);
        Assert.Contains("Salut", clean);
    }

    [Theory]
    [InlineData("a.exe", "application/octet-stream")]
    [InlineData("a.svg", "image/svg+xml")]
    [InlineData("a.png", "image/jpeg")]
    [InlineData("a.png", "image/png")] // right name and MIME, wrong content
    public void DisallowedFilesAreRejected(string name, string mime) =>
        Assert.NotNull(FileRules.Validate(name, mime, 100, "MZ not a png!!!!"u8.ToArray(), out _, out _, out _));

    [Fact]
    public void OversizedFileIsRejected() =>
        Assert.NotNull(FileRules.Validate("a.pdf", "application/pdf", FileRules.MaxDocumentBytes + 1, "%PDF-1.7"u8.ToArray(), out _, out _, out _));

    [Fact]
    public void ContactFormRequiresConsent()
    {
        var result = new ContactValidator().Validate(new ContactInput("Ana", "ana@example.com", null, "Un mesaj suficient de lung.", false, null));
        Assert.Contains(result.Errors, e => e.PropertyName == "Consent");
    }

    [Fact]
    public void GroupAgeRangeMustBeOrdered()
    {
        var input = new GroupInput("A", null, "", "", "", 5, 3, Mascot.Bee, 0, null, [], [], ContentStatus.Draft, null);
        Assert.False(new GroupValidator().Validate(input).IsValid);
    }
}
