using CorporateOnboarding.Api.Persistence.Seed;

namespace CorporateOnboarding.Api.Persistence;

public static class DatabaseInitialiser
{
    public static async Task InitialiseDatabaseAsync(this WebApplication app)
    {
        await using var scope = app.Services.CreateAsyncScope();
        var services = scope.ServiceProvider;
        var db = services.GetRequiredService<ApplicationDbContext>();

        if (db.Database.IsRelational())
            await db.Database.MigrateAsync();
        else
            await db.Database.EnsureCreatedAsync();

        await ReferenceDataSeeder.SeedAsync(db);

        var demo = services.GetRequiredService<IOptions<DemoSettings>>().Value;
        if (demo.Enabled && demo.SeedSampleApplications)
            await DemoData.SeedIfEmptyAsync(db, services.GetRequiredService<TimeProvider>());
    }
}
