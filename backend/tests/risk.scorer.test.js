// ============================================
// PayFlux AI - Risk Scorer Tests
// backend/tests/risk.scorer.test.js
// ============================================

const { calculateRisk } = require('../src/intelligence/risk.scorer');

describe('Risk Scorer', () => {
  test('should return low risk for user with no flags and not a new user', () => {
    const flags = [];
    const context = { isNewUser: false };
    const result = calculateRisk(flags, context);
    expect(result).toEqual({ riskScore: 0, riskLevel: 'low' });
  });

  test('should add 10 to risk score for new user', () => {
    const flags = [];
    const context = { isNewUser: true };
    const result = calculateRisk(flags, context);
    expect(result).toEqual({ riskScore: 10, riskLevel: 'low' });
  });

  test('should aggregate severities correctly', () => {
    const flags = [
      { severity: 'info' },
      { severity: 'warning' },
      { severity: 'critical' }
    ];
    const context = { isNewUser: false };
    const result = calculateRisk(flags, context);
    // score = 5 (info) + 20 (warning) + 40 (critical) = 65
    expect(result).toEqual({ riskScore: 65, riskLevel: 'high' });
  });

  test('should cap risk score at 100', () => {
    const flags = [
      { severity: 'critical' },
      { severity: 'critical' },
      { severity: 'critical' }
    ];
    const context = { isNewUser: true };
    const result = calculateRisk(flags, context);
    // score = 40 * 3 + 10 = 130 -> capped at 100
    expect(result).toEqual({ riskScore: 100, riskLevel: 'critical' });
  });

  test('should map risk scores to correct levels', () => {
    // <= 20 low
    expect(calculateRisk([], { isNewUser: true })).toEqual({ riskScore: 10, riskLevel: 'low' });
    expect(calculateRisk([{ severity: 'warning' }], { isNewUser: false })).toEqual({ riskScore: 20, riskLevel: 'low' });
    
    // <= 50 medium
    expect(calculateRisk([{ severity: 'warning' }], { isNewUser: true })).toEqual({ riskScore: 30, riskLevel: 'medium' });
    expect(calculateRisk([{ severity: 'critical' }, { severity: 'info' }], { isNewUser: false })).toEqual({ riskScore: 45, riskLevel: 'medium' });
    
    // <= 75 high
    expect(calculateRisk([{ severity: 'critical' }, { severity: 'warning' }], { isNewUser: false })).toEqual({ riskScore: 60, riskLevel: 'high' });
    
    // > 75 critical
    expect(calculateRisk([{ severity: 'critical' }, { severity: 'critical' }], { isNewUser: true })).toEqual({ riskScore: 90, riskLevel: 'critical' });
  });
});
