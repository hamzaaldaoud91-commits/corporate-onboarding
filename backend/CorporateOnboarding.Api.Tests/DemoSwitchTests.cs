using System.Net;
using CorporateOnboarding.Api.Tests.Infrastructure;

namespace CorporateOnboarding.Api.Tests;

public sealed class DemoOffFactory : TestApiFactory
{
    protected override bool DemoEnabled => false;
}

public class DemoSwitchTests(DemoOffFactory factory) : IClassFixture<DemoOffFactory>
{
    [Theory]
    [InlineData("GET", "/api/demo")]
    [InlineData("POST", "/api/demo/reset")]
    public async Task The_demo_endpoints_do_not_exist_when_the_demo_is_off(string method, string url)
    {
        var response = await factory.CreateClient().SendAsync(new HttpRequestMessage(new HttpMethod(method), url));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task No_sample_applications_are_loaded_when_the_demo_is_off()
    {
        var response = await factory.CreateClient().GetStringAsync("/api/applications");

        Assert.Equal("[]", response);
    }
}
