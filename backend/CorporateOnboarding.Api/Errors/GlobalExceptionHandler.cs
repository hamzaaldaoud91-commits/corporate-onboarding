using Microsoft.AspNetCore.Diagnostics;

namespace CorporateOnboarding.Api.Errors;

public class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is BadHttpRequestException { StatusCode: StatusCodes.Status413PayloadTooLarge })
            return await WriteAsync(httpContext, StatusCodes.Status413PayloadTooLarge, "Request.TooLarge",
                "The file is too large.", cancellationToken);

        logger.LogError(exception, "Something went wrong: {Message}", exception.Message);
        return await WriteAsync(httpContext, StatusCodes.Status500InternalServerError, "Server.Unexpected",
            "Something went wrong. Please try again.", cancellationToken);
    }

    private static async Task<bool> WriteAsync(HttpContext httpContext, int status, string code, string detail, CancellationToken cancellationToken)
    {
        var problem = new ProblemDetails
        {
            Status = status,
            Title = Microsoft.AspNetCore.WebUtilities.ReasonPhrases.GetReasonPhrase(status),
            Detail = detail,
            Type = $"https://httpstatuses.io/{status}"
        };
        problem.Extensions["code"] = code;
        problem.Extensions["traceId"] = httpContext.TraceIdentifier;

        httpContext.Response.StatusCode = status;
        await httpContext.Response.WriteAsJsonAsync(problem, options: null, contentType: "application/problem+json", cancellationToken);
        return true;
    }
}
