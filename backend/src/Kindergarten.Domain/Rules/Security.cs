namespace Kindergarten.Domain.Rules;

public static class Roles
{
    public const string SuperAdmin = "SuperAdmin";
    public const string Admin = "Admin";
    public const string Editor = "Editor";
    public static readonly string[] All = [SuperAdmin, Admin, Editor];
}

public static class Permissions
{
    public const string ClaimType = "permission";

    // Grantable to editors, one by one.
    public const string Groups = "groups";
    public const string Galleries = "galleries";
    public const string Media = "media";
    public const string Announcements = "announcements";
    public const string Schedules = "schedules";
    public const string Curriculum = "curriculum";
    public const string Events = "events";
    public const string Documents = "documents";

    // Never granted to editors.
    public const string Publish = "publish";
    public const string Approve = "approve";
    public const string Delete = "delete";
    public const string Settings = "settings";
    public const string Audit = "audit";
    public const string Users = "users";

    public static readonly string[] EditorGrantable =
        [Groups, Galleries, Media, Announcements, Schedules, Curriculum, Events, Documents];

    public static IReadOnlyList<string> For(IEnumerable<string> roles, IEnumerable<string> claims)
    {
        var r = roles.ToHashSet();
        if (r.Contains(Roles.SuperAdmin))
            return [.. EditorGrantable, Publish, Approve, Delete, Settings, Audit, Users];
        if (r.Contains(Roles.Admin))
            return [.. EditorGrantable, Publish, Approve, Delete, Settings, Audit];
        return r.Contains(Roles.Editor) ? [.. claims.Intersect(EditorGrantable)] : [];
    }
}
