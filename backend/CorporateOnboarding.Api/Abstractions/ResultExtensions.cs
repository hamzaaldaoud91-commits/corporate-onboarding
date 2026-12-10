using Microsoft.AspNetCore.WebUtilities;

namespace CorporateOnboarding.Api.Abstractions;

public static class ResultExtensions
{
    public static ObjectResult ToProblem(this Result result)
    {
        if (result.IsSuccess)
            throw new InvalidOperationException("Cannot convert success result to a problem");

        var status = result.Error.StatusCode ?? StatusCodes.Status400BadRequest;
        var problem = new ProblemDetails
        {
            Status = status,
            Title = ReasonPhrases.GetReasonPhrase(status),
            Detail = result.Error.Description,
            Type = $"https://httpstatuses.io/{status}"
        };

        problem.Extensions["code"] = result.Error.Code;
        if (result.Error.Data is not null)
            foreach (var (key, value) in result.Error.Data)
                problem.Extensions[key] = value;

        return new ObjectResult(problem) { StatusCode = status };
    }
}
