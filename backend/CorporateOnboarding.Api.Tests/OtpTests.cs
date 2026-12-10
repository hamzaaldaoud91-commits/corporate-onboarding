using System.Net;
using CorporateOnboarding.Api.Contracts.Otp;
using CorporateOnboarding.Api.Enums;
using CorporateOnboarding.Api.Tests.Infrastructure;

namespace CorporateOnboarding.Api.Tests;

public class OtpTests(TestApiFactory factory) : IClassFixture<TestApiFactory>
{
    private readonly TestFlow _flow = new(factory.CreateClient());

    [Fact]
    public async Task Wrong_code_counts_down_then_locks_the_code_after_three_attempts()
    {
        var sent = await TestFlow.ReadAsync<OtpChallengeResponse>(await _flow.SendOtpAsync(OtpChannel.Mobile, TestFlow.NewMobile()));
        Assert.Equal(3, sent.MaxAttempts);

        var first = await TestFlow.ProblemAsync(await _flow.VerifyOtpAsync(sent.ChallengeId, "111111"));
        Assert.Equal("Otp.Incorrect", first.GetProperty("code").GetString());
        Assert.Equal(2, first.GetProperty("attemptsRemaining").GetInt32());
        Assert.Equal("Incorrect code. You have 2 attempts left.", first.GetProperty("detail").GetString());

        var second = await TestFlow.ProblemAsync(await _flow.VerifyOtpAsync(sent.ChallengeId, "222222"));
        Assert.Equal("Incorrect code. You have 1 attempt left.", second.GetProperty("detail").GetString());

        var third = await TestFlow.ProblemAsync(await _flow.VerifyOtpAsync(sent.ChallengeId, "333333"));
        Assert.Equal("Otp.MaxAttempts", third.GetProperty("code").GetString());

        var locked = await _flow.VerifyOtpAsync(sent.ChallengeId);
        Assert.Equal(HttpStatusCode.BadRequest, locked.StatusCode);
        Assert.Equal("Otp.MaxAttempts", (await TestFlow.ProblemAsync(locked)).GetProperty("code").GetString());
    }

    [Fact]
    public async Task Expired_code_is_refused()
    {
        var sent = await TestFlow.ReadAsync<OtpChallengeResponse>(await _flow.SendOtpAsync(OtpChannel.Mobile, TestFlow.NewMobile()));
        factory.Clock.Advance(TimeSpan.FromSeconds(sent.ExpiresInSeconds + 1));

        var problem = await TestFlow.ProblemAsync(await _flow.VerifyOtpAsync(sent.ChallengeId));
        Assert.Equal("Otp.Expired", problem.GetProperty("code").GetString());
        Assert.Equal("This code has expired. Please request a new code.", problem.GetProperty("detail").GetString());
    }

    [Fact]
    public async Task Email_code_needs_the_mobile_verified_first()
    {
        var response = await _flow.SendOtpAsync(OtpChannel.Email, TestFlow.NewEmail());

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("Otp.MobileNotVerified", (await TestFlow.ProblemAsync(response)).GetProperty("code").GetString());
    }

    [Fact]
    public async Task A_new_code_waits_for_the_cooldown_and_replaces_the_previous_one()
    {
        var mobile = TestFlow.NewMobile();
        var first = await TestFlow.ReadAsync<OtpChallengeResponse>(await _flow.SendOtpAsync(OtpChannel.Mobile, mobile));

        var tooSoon = await _flow.SendOtpAsync(OtpChannel.Mobile, mobile);
        Assert.Equal(HttpStatusCode.TooManyRequests, tooSoon.StatusCode);

        factory.Clock.Advance(TimeSpan.FromSeconds(first.ResendInSeconds));
        var second = await TestFlow.ReadAsync<OtpChallengeResponse>(await _flow.SendOtpAsync(OtpChannel.Mobile, mobile));

        Assert.Equal("Otp.Expired", (await TestFlow.ProblemAsync(await _flow.VerifyOtpAsync(first.ChallengeId))).GetProperty("code").GetString());
        Assert.Equal(HttpStatusCode.OK, (await _flow.VerifyOtpAsync(second.ChallengeId)).StatusCode);
    }

    [Fact]
    public async Task Personal_email_addresses_are_refused()
    {
        var mobileToken = await _flow.VerifiedTokenAsync(OtpChannel.Mobile, TestFlow.NewMobile());
        var response = await _flow.SendOtpAsync(OtpChannel.Email, "someone@gmail.com", mobileToken);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("Please use a business email address, not a personal one", await TestFlow.FieldErrorsAsync(response));
    }
}
