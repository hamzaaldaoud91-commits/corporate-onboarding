using CorporateOnboarding.Api.Contracts.Applications;
using CorporateOnboarding.Api.Contracts.Stakeholders;
using CorporateOnboarding.Api.Enums;
using CorporateOnboarding.Api.Tests.Infrastructure;
using FluentValidation;
using Microsoft.Extensions.DependencyInjection;

namespace CorporateOnboarding.Api.Tests;

public class ValidationTests(TestApiFactory factory) : IClassFixture<TestApiFactory>
{
    private async Task<string[]> ErrorsAsync<T>(T request)
    {
        _ = factory.Server;
        using var scope = factory.Services.CreateScope();
        var validator = scope.ServiceProvider.GetRequiredService<IValidator<T>>();
        var result = await validator.ValidateAsync(request);
        return result.Errors.Select(e => e.ErrorMessage).ToArray();
    }

    private static CreateApplicationRequest Lead(string company = "Al Noor Trading L.L.C.", string name = "Sara Ahmed",
        string email = "sara@alnoor.ae", string mobile = "501234567") =>
        new(company, name, email, mobile, "mobile-token", "email-token");

    [Theory]
    [InlineData("A")]
    [InlineData("!!!")]
    [InlineData("12345")]
    public async Task Company_name(string value) =>
        Assert.Equal(["Please enter a valid Company Name"], await ErrorsAsync(Lead(company: value)));

    [Theory]
    [InlineData("Sara")]
    [InlineData("Sara Ahmed3")]
    [InlineData("Sara-Ahmed")]
    [InlineData("Sara  Ahmed")]
    public async Task Representative_name_is_alphabets_only_with_first_and_last_name(string value) =>
        Assert.Equal(["Please enter a valid Full Name"], await ErrorsAsync(Lead(name: value)));

    [Theory]
    [InlineData("Sara Ahmed Khan")]
    [InlineData("سارة أحمد")]
    public async Task Representative_name_accepts_letters_of_any_alphabet(string value) =>
        Assert.Empty(await ErrorsAsync(Lead(name: value)));

    [Theory]
    [InlineData("sara.alnoor.ae", "Please enter a valid Business Email")]
    [InlineData("sara@gmail.com", "Please use a business email address, not a personal one")]
    [InlineData("sara@Hotmail.com", "Please use a business email address, not a personal one")]
    public async Task Business_email(string value, string message) =>
        Assert.Equal([message], await ErrorsAsync(Lead(email: value)));

    [Theory]
    [InlineData("401234567")]
    [InlineData("50123456")]
    [InlineData("5012345678")]
    [InlineData("50123456a")]
    public async Task Mobile_is_9_digits_starting_with_5(string value) =>
        Assert.Equal(["Please enter a valid Mobile Number"], await ErrorsAsync(Lead(mobile: value)));

    private static StakeholderRequest Person(string nationality = "AE", DateOnly? born = null, string? taxId = null, UsAddressDto? address = null) =>
        new(null, StakeholderType.Individual, "shareholder", 50m, "Sara Ahmed", nationality, born ?? new DateOnly(1985, 1, 1),
            "P1234567", null, null, null, taxId, address);

    [Fact]
    public async Task A_us_national_needs_a_9_digit_tin_and_a_us_address()
    {
        Assert.Equal(["Please enter a valid TIN/SSN (9 digits)", "Please enter a valid Address"],
            await ErrorsAsync(Person("US")));

        Assert.Contains("Please enter a valid TIN/SSN (9 digits)",
            await ErrorsAsync(Person("US", taxId: "12345678", address: new UsAddressDto("10 Main Street", "Austin", "TX", "73301"))));

        Assert.Equal(["Please enter a valid ZIP Code"],
            await ErrorsAsync(Person("US", taxId: "123456789", address: new UsAddressDto("10 Main Street", "Austin", "TX", "7330"))));

        Assert.Empty(await ErrorsAsync(Person("US", taxId: "123456789", address: new UsAddressDto("10 Main Street", "Austin", "TX", "73301-1234"))));
    }

    [Fact]
    public async Task Other_nationalities_need_no_us_details() =>
        Assert.Empty(await ErrorsAsync(Person("AE")));

    [Fact]
    public async Task Stakeholders_must_be_adults()
    {
        var tenYearsOld = DateOnly.FromDateTime(factory.Clock.GetUtcNow().UtcDateTime).AddYears(-10);
        Assert.Equal(["Stakeholder must be at least 18 years old"], await ErrorsAsync(Person(born: tenYearsOld)));
    }

    [Fact]
    public async Task Ownership_is_between_0_and_100_with_two_decimals()
    {
        var person = Person();
        Assert.Equal(["Please enter a valid Ownership Percentage"], await ErrorsAsync(person with { OwnershipPercentage = 100.5m }));
        Assert.Equal(["Please enter a valid Ownership Percentage"], await ErrorsAsync(person with { OwnershipPercentage = 10.555m }));
        Assert.Empty(await ErrorsAsync(person with { OwnershipPercentage = 33.33m }));
    }
}
