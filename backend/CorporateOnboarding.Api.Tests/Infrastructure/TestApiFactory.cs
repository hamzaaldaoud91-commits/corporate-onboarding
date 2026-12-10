using CorporateOnboarding.Api.Interfaces;
using CorporateOnboarding.Api.Persistence;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Time.Testing;

namespace CorporateOnboarding.Api.Tests.Infrastructure;

public class TestApiFactory : WebApplicationFactory<Program>
{
    private readonly string _database = $"onboarding-tests-{Guid.NewGuid():N}";

    public FakeTimeProvider Clock { get; } = new(new DateTimeOffset(2026, 12, 8, 8, 0, 0, TimeSpan.Zero));

    protected virtual bool DemoEnabled => true;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");

        builder.ConfigureAppConfiguration((_, configuration) => configuration.AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Demo:Enabled"] = DemoEnabled ? "true" : "false",
            ["Demo:SeedSampleApplications"] = "true",
            ["Demo:UploadFailureKeyword"] = "fail",
            ["Otp:DemoCode"] = TestFlow.OtpCode,
            ["Serilog:MinimumLevel:Default"] = "Warning"
        }));

        builder.ConfigureServices(services =>
        {
            services.RemoveAll<DbContextOptions<ApplicationDbContext>>();
            services.RemoveAll<IDbContextOptionsConfiguration<ApplicationDbContext>>();
            services.AddDbContext<ApplicationDbContext>(options => options
                .UseInMemoryDatabase(_database)
                .ConfigureWarnings(warnings => warnings.Ignore(InMemoryEventId.TransactionIgnoredWarning)));

            services.RemoveAll<TimeProvider>();
            services.AddSingleton<TimeProvider>(Clock);

            services.RemoveAll<IReferenceNumberGenerator>();
            services.AddSingleton<IReferenceNumberGenerator, SequentialReferenceNumberGenerator>();

            services.RemoveAll<IFileStorage>();
            services.AddSingleton<IFileStorage, InMemoryFileStorage>();
        });
    }
}

public sealed class SequentialReferenceNumberGenerator : IReferenceNumberGenerator
{
    private long _next = 1000;

    public Task<string> NextAsync(CancellationToken cancellationToken = default) =>
        Task.FromResult($"CAO-2026-{Interlocked.Increment(ref _next):D6}");
}

public sealed class InMemoryFileStorage : IFileStorage
{
    private readonly System.Collections.Concurrent.ConcurrentDictionary<string, byte[]> _files = new();

    public IReadOnlyCollection<string> Paths => _files.Keys.ToList();

    public Task<string> SaveAsync(Guid applicationId, string documentType, string extension, byte[] content, CancellationToken cancellationToken = default)
    {
        var path = $"{applicationId:N}/{documentType}-{Guid.NewGuid():N}{extension}";
        _files[path] = content;
        return Task.FromResult(path);
    }

    public Task DeleteAsync(string path, CancellationToken cancellationToken = default)
    {
        _files.TryRemove(path, out _);
        return Task.CompletedTask;
    }

    public Task DeleteAllAsync(CancellationToken cancellationToken = default)
    {
        _files.Clear();
        return Task.CompletedTask;
    }
}
