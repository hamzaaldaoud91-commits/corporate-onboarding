namespace CorporateOnboarding.Api.Abstractions;

public record Error(string Code, string Description, int? StatusCode)
{
    public static readonly Error None = new(string.Empty, string.Empty, null);

    public IReadOnlyDictionary<string, object?>? Data { get; init; }
}
