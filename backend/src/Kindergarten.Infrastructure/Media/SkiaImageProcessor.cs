using Kindergarten.Application.Abstractions;
using SkiaSharp;

namespace Kindergarten.Infrastructure.Media;

/// <summary>Decodes and re-encodes as WebP, which discards EXIF (including GPS) and any hidden payload.</summary>
public sealed class SkiaImageProcessor : IImageProcessor
{
    private const long MaxPixels = 50_000_000;

    public IReadOnlyList<ImageVariant> Process(Stream input, IReadOnlyList<(string Name, int MaxSide)> sizes)
    {
        using var data = SKData.Create(input);
        using var codec = SKCodec.Create(data) ?? throw new InvalidDataException("Fișierul nu este o imagine validă.");
        if ((long)codec.Info.Width * codec.Info.Height > MaxPixels) throw new InvalidDataException("Imaginea are o rezoluție prea mare (maxim 50 MP).");
        using var decoded = SKBitmap.Decode(codec) ?? throw new InvalidDataException("Imaginea este coruptă.");
        using var upright = Orient(decoded, codec.EncodedOrigin);

        return sizes.Select(size =>
        {
            var scale = Math.Min(1f, size.MaxSide / (float)Math.Max(upright.Width, upright.Height));
            var info = new SKImageInfo(Math.Max(1, (int)(upright.Width * scale)), Math.Max(1, (int)(upright.Height * scale)));
            using var resized = upright.Resize(info, new SKSamplingOptions(SKFilterMode.Linear, SKMipmapMode.Linear))
                                ?? throw new InvalidDataException("Imaginea nu a putut fi procesată.");
            using var image = SKImage.FromBitmap(resized);
            using var encoded = image.Encode(SKEncodedImageFormat.Webp, 82);
            return new ImageVariant(size.Name, encoded.ToArray(), info.Width, info.Height);
        }).ToList();
    }

    private static SKBitmap Orient(SKBitmap source, SKEncodedOrigin origin)
    {
        if (origin == SKEncodedOrigin.TopLeft) return source.Copy();
        float w = source.Width, h = source.Height;
        var swap = origin >= SKEncodedOrigin.LeftTop;
        var result = new SKBitmap(swap ? source.Height : source.Width, swap ? source.Width : source.Height);
        using var canvas = new SKCanvas(result);
        // Matrices as (scaleX, skewX, transX, skewY, scaleY, transY).
        var m = origin switch
        {
            SKEncodedOrigin.TopRight => new SKMatrix(-1, 0, w, 0, 1, 0, 0, 0, 1),
            SKEncodedOrigin.BottomRight => new SKMatrix(-1, 0, w, 0, -1, h, 0, 0, 1),
            SKEncodedOrigin.BottomLeft => new SKMatrix(1, 0, 0, 0, -1, h, 0, 0, 1),
            SKEncodedOrigin.LeftTop => new SKMatrix(0, 1, 0, 1, 0, 0, 0, 0, 1),
            SKEncodedOrigin.RightTop => new SKMatrix(0, -1, h, 1, 0, 0, 0, 0, 1),
            SKEncodedOrigin.RightBottom => new SKMatrix(0, -1, h, -1, 0, w, 0, 0, 1),
            _ => new SKMatrix(0, 1, 0, -1, 0, w, 0, 0, 1),
        };
        canvas.SetMatrix(m);
        canvas.DrawBitmap(source, 0, 0);
        return result;
    }
}
