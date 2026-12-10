namespace CorporateOnboarding.Api.Services;

public class SqlServerReferenceNumberGenerator(ApplicationDbContext db, TimeProvider clock) : IReferenceNumberGenerator
{
    public async Task<string> NextAsync(CancellationToken cancellationToken = default)
    {
        var connection = db.Database.GetDbConnection();
        await db.Database.OpenConnectionAsync(cancellationToken);
        try
        {
            await using var command = connection.CreateCommand();
            command.CommandText = $"SELECT NEXT VALUE FOR [{ApplicationDbContext.ReferenceSequence}]";
            var next = Convert.ToInt64(await command.ExecuteScalarAsync(cancellationToken));
            return $"CAO-{clock.GetUtcNow().Year}-{next:D6}";
        }
        finally
        {
            await db.Database.CloseConnectionAsync();
        }
    }
}
