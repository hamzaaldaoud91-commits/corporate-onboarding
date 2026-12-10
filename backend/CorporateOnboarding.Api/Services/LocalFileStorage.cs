namespace CorporateOnboarding.Api.Services;

public class LocalFileStorage(IOptions<UploadSettings> options, IWebHostEnvironment environment, ILogger<LocalFileStorage> logger) : IFileStorage
{
    private string Root => Path.GetFullPath(Path.Combine(environment.ContentRootPath, options.Value.StoragePath));

    public async Task<string> SaveAsync(Guid applicationId, string documentType, string extension, byte[] content, CancellationToken cancellationToken = default)
    {
        var relative = $"{applicationId:N}/{documentType}-{Guid.NewGuid():N}{extension}";
        var fullPath = Resolve(relative) ?? throw new InvalidOperationException("Invalid storage path.");

        Directory.CreateDirectory(Path.GetDirectoryName(fullPath)!);
        await File.WriteAllBytesAsync(fullPath, content, cancellationToken);
        return relative;
    }

    public Task DeleteAsync(string path, CancellationToken cancellationToken = default)
    {
        var fullPath = Resolve(path);
        try
        {
            if (fullPath is not null && File.Exists(fullPath))
                File.Delete(fullPath);
        }
        catch (IOException exception)
        {
            logger.LogWarning(exception, "Couldn't delete the uploaded file {Path}", path);
        }

        return Task.CompletedTask;
    }

    public Task DeleteAllAsync(CancellationToken cancellationToken = default)
    {
        if (Directory.Exists(Root))
            Directory.Delete(Root, recursive: true);
        return Task.CompletedTask;
    }

    private string? Resolve(string relative)
    {
        var fullPath = Path.GetFullPath(Path.Combine(Root, relative));
        return fullPath.StartsWith(Root + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase) ? fullPath : null;
    }
}
