import { HttpErrorResponse } from '@angular/common/http';
import { problemMessage, toApiProblem } from '../../core/http/api-problem';
import { furthestStep, isEditable, resumeStep, stepSlug } from './wizard-steps';

describe('wizard steps', () => {
  it('resumes at the last completed step, as the brief says', () => {
    expect(resumeStep({ lastCompletedStep: 3 })).toBe(3);
    expect(resumeStep({ lastCompletedStep: 0 })).toBe(1);
  });

  it('opens at most one step past the last completed one', () => {
    expect(furthestStep(null)).toBe(1);
    expect(furthestStep({ lastCompletedStep: 3 })).toBe(4);
    expect(furthestStep({ lastCompletedStep: 6 })).toBe(6);
  });

  it('lets only unsubmitted applications be edited', () => {
    expect(isEditable({ status: null })).toBe(true);
    expect(isEditable({ status: 'Draft' })).toBe(true);
    expect(isEditable({ status: 'Submitted' })).toBe(false);
  });

  it('maps step numbers to URLs', () => {
    expect(stepSlug(2)).toBe('trade-licence');
    expect(stepSlug(6)).toBe('review');
  });
});

describe('API problems', () => {
  it('reads the code and the values a screen needs', () => {
    const problem = toApiProblem(
      new HttpErrorResponse({ status: 400, error: { code: 'Otp.Incorrect', detail: 'Incorrect code.', attemptsRemaining: 2 } }),
    );
    expect(problem.code).toBe('Otp.Incorrect');
    expect(problemMessage(problem)).toEqual({ key: 'apiErrors.Otp.Incorrect', params: { attemptsRemaining: 2 } });
  });

  it('reads validation errors by field', () => {
    const problem = toApiProblem(
      new HttpErrorResponse({ status: 400, error: { errors: { CompanyName: ['Please enter a valid Company Name'] } } }),
    );
    expect(problem.fieldErrors).toEqual({ companyName: ['Please enter a valid Company Name'] });
  });

  it('tells a network failure from a server error', () => {
    expect(problemMessage(toApiProblem(new HttpErrorResponse({ status: 0 })))).toEqual({ key: 'apiErrors.Network' });
    expect(problemMessage(toApiProblem(new HttpErrorResponse({ status: 500 })))).toEqual({ key: 'apiErrors.Server.Unexpected' });
  });
});
