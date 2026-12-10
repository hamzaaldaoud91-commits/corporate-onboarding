using System.Reflection;
using System.Text.Json.Serialization;
using CorporateOnboarding.Api.Services;
using SharpGrip.FluentValidation.AutoValidation.Mvc.Extensions;

namespace CorporateOnboarding.Api;

public static class DependencyInjection
{
    public static IServiceCollection AddDependencies(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddControllers().AddJsonOptions(options =>
            options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));

        services.AddOpenApi();
        services.AddCorsConfig(configuration);
        services.AddDatabaseConfig(configuration);
        services.AddSettingsConfig();
        services.AddFluentValidationConfig();

        services.AddMemoryCache();
        services.AddHttpContextAccessor();
        services.AddSingleton(TimeProvider.System);

        services.AddSingleton<DemoState>();
        services.AddSingleton<IFileStorage, LocalFileStorage>();
        services.AddSingleton<ITradeLicenceOcrService, MockTradeLicenceOcrService>();
        services.AddSingleton<IOtpSender, MockOtpSender>();

        services.AddScoped<IReferenceNumberGenerator, SqlServerReferenceNumberGenerator>();
        services.AddScoped<IReferenceDataService, ReferenceDataService>();
        services.AddScoped<IOtpService, OtpService>();
        services.AddScoped<IApplicationService, ApplicationService>();
        services.AddScoped<IDocumentService, DocumentService>();
        services.AddScoped<ISubmissionService, SubmissionService>();
        services.AddScoped<IAuditService, AuditService>();
        services.AddScoped<IDemoService, DemoService>();

        services.AddExceptionHandler<GlobalExceptionHandler>();
        services.AddProblemDetails();

        return services;
    }

    private static IServiceCollection AddDatabaseConfig(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found.");

        services.AddDbContext<ApplicationDbContext>(options =>
            options.UseSqlServer(connectionString, sql =>
            {
                sql.UseCompatibilityLevel(150);
                sql.EnableRetryOnFailure(3);
            }));

        return services;
    }

    private static IServiceCollection AddSettingsConfig(this IServiceCollection services)
    {
        services.AddOptions<OtpSettings>().BindConfiguration(OtpSettings.SectionName).ValidateDataAnnotations().ValidateOnStart();
        services.AddOptions<UploadSettings>().BindConfiguration(UploadSettings.SectionName).ValidateDataAnnotations().ValidateOnStart();
        services.AddOptions<DemoSettings>().BindConfiguration(DemoSettings.SectionName);
        return services;
    }

    private static IServiceCollection AddFluentValidationConfig(this IServiceCollection services)
    {
        services.AddValidatorsFromAssembly(Assembly.GetExecutingAssembly());
        services.AddFluentValidationAutoValidation();
        return services;
    }

    private static IServiceCollection AddCorsConfig(this IServiceCollection services, IConfiguration configuration)
    {
        var origins = configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
        services.AddCors(options => options.AddDefaultPolicy(policy =>
            policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod()));
        return services;
    }
}
