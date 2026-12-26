using System.Text.RegularExpressions;
using Kindergarten.Domain.Enums;

namespace Kindergarten.Domain.Rules;

/// <summary>Only the video id is stored, so arbitrary embed URLs can never reach the page.</summary>
public static partial class ExternalVideo
{
    [GeneratedRegex(@"^https://(?:www\.)?(?:youtube\.com/(?:watch\?v=|embed/|shorts/)|youtu\.be/)([A-Za-z0-9_-]{11})(?:[?&#].*)?$")]
    private static partial Regex YouTube();

    [GeneratedRegex(@"^https://(?:www\.)?(?:vimeo\.com/|player\.vimeo\.com/video/)(\d{5,12})(?:[?/#].*)?$")]
    private static partial Regex Vimeo();

    public static bool TryParse(string? url, out VideoProvider provider, out string id)
    {
        foreach (var (regex, p) in new[] { (YouTube(), VideoProvider.YouTube), (Vimeo(), VideoProvider.Vimeo) })
        {
            var m = regex.Match(url?.Trim() ?? "");
            if (!m.Success) continue;
            (provider, id) = (p, m.Groups[1].Value);
            return true;
        }
        (provider, id) = (default, "");
        return false;
    }
}
