using Kindergarten.Domain.Enums;

namespace Kindergarten.Application.Media;

/// <summary>Allow-list by extension, declared MIME type, file signature and size.</summary>
public static class FileRules
{
    public const long MaxImageBytes = 15 * 1024 * 1024;
    public const long MaxVideoBytes = 200 * 1024 * 1024;
    public const long MaxDocumentBytes = 20 * 1024 * 1024;

    private sealed record Rule(MediaKind Kind, string Mime, Func<byte[], bool> Signature);

    private static bool At(byte[] h, int offset, params byte[] magic) =>
        h.Length >= offset + magic.Length && h.AsSpan(offset, magic.Length).SequenceEqual(magic);

    private static bool Jpeg(byte[] h) => At(h, 0, 0xFF, 0xD8, 0xFF);

    private static readonly Dictionary<string, Rule> Rules = new(StringComparer.OrdinalIgnoreCase)
    {
        [".jpg"] = new(MediaKind.Image, "image/jpeg", Jpeg),
        [".jpeg"] = new(MediaKind.Image, "image/jpeg", Jpeg),
        [".png"] = new(MediaKind.Image, "image/png", h => At(h, 0, 0x89, 0x50, 0x4E, 0x47)),
        [".webp"] = new(MediaKind.Image, "image/webp", h => At(h, 0, "RIFF"u8.ToArray()) && At(h, 8, "WEBP"u8.ToArray())),
        [".mp4"] = new(MediaKind.Video, "video/mp4", h => At(h, 4, "ftyp"u8.ToArray())),
        [".webm"] = new(MediaKind.Video, "video/webm", h => At(h, 0, 0x1A, 0x45, 0xDF, 0xA3)),
        [".pdf"] = new(MediaKind.Document, "application/pdf", h => At(h, 0, "%PDF-"u8.ToArray())),
    };

    public static long Limit(MediaKind kind) => kind switch
    {
        MediaKind.Image => MaxImageBytes,
        MediaKind.Video => MaxVideoBytes,
        _ => MaxDocumentBytes,
    };

    /// <summary>Returns an error message, or null when the file is acceptable.</summary>
    public static string? Validate(string fileName, string contentType, long length, byte[] header,
        out MediaKind kind, out string mime, out string extension)
    {
        extension = Path.GetExtension(fileName).ToLowerInvariant();
        (kind, mime) = (default, "");
        if (!Rules.TryGetValue(extension, out var rule)) return "Tip de fișier nepermis (JPG, PNG, WEBP, MP4, WEBM, PDF).";
        (kind, mime) = (rule.Kind, rule.Mime);
        if (!string.Equals(contentType, rule.Mime, StringComparison.OrdinalIgnoreCase)) return "Tipul MIME nu corespunde extensiei.";
        if (length <= 0) return "Fișierul este gol.";
        if (length > Limit(kind)) return $"Fișierul depășește limita de {Limit(kind) / 1024 / 1024} MB.";
        return rule.Signature(header) ? null : "Conținutul fișierului nu corespunde extensiei.";
    }
}
