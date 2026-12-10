namespace CorporateOnboarding.Api.Interfaces;

public interface IApplicationService
{
    Task<IReadOnlyList<ApplicationSummaryResponse>> ListAsync(ApplicationListQuery query, CancellationToken cancellationToken = default);
    Task<Result<ApplicationResponse>> GetAsync(Guid id, CancellationToken cancellationToken = default);
    Task<Result<ApplicationResponse>> CreateAsync(CreateApplicationRequest request, CancellationToken cancellationToken = default);
    Task<Result<ApplicationResponse>> UpdateLeadAsync(Guid id, UpdateLeadRequest request, CancellationToken cancellationToken = default);
    Task<Result<ApplicationResponse>> SaveTradeLicenceAsync(Guid id, SaveTradeLicenceRequest request, CancellationToken cancellationToken = default);
    Task<Result<ApplicationResponse>> SaveCompanyDetailsAsync(Guid id, SaveCompanyDetailsRequest request, CancellationToken cancellationToken = default);
    Task<Result<ApplicationResponse>> SaveStakeholdersAsync(Guid id, SaveStakeholdersRequest request, CancellationToken cancellationToken = default);
    Task<Result<ApplicationResponse>> CompleteDocumentsAsync(Guid id, CancellationToken cancellationToken = default);
}
