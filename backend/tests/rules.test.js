// ============================================
// PayFlux AI - Rules Evaluation Tests
// backend/tests/rules.test.js
// ============================================

const amountRules = require('../src/intelligence/rules/amount.rules');
const frequencyRules = require('../src/intelligence/rules/frequency.rules');
const contextRules = require('../src/intelligence/rules/context.rules');
const deviceRules = require('../src/intelligence/rules/device.rules');

describe('Amount Rules', () => {
  test('should flag very high amount > 1,00,000 Rupees', () => {
    const context = {
      amount: 10000001, // ₹100,000.01
      userMetadata: { avgTransactionAmount: 0 },
      isNewUser: false
    };
    const flags = amountRules.evaluate(context);
    expect(flags).toContainEqual(expect.objectContaining({
      rule: 'very_high_amount',
      severity: 'critical'
    }));
  });

  test('should flag suspicious round large amounts', () => {
    const context = {
      amount: 6000000, // ₹60,000 (round multiple of 10,000)
      userMetadata: { avgTransactionAmount: 0 },
      isNewUser: false
    };
    const flags = amountRules.evaluate(context);
    expect(flags).toContainEqual(expect.objectContaining({
      rule: 'round_large_amount',
      severity: 'info'
    }));
  });

  test('should flag new user with high amount > 10,000 Rupees', () => {
    const context = {
      amount: 1500000, // ₹15,000
      userMetadata: {},
      isNewUser: true
    };
    const flags = amountRules.evaluate(context);
    expect(flags).toContainEqual(expect.objectContaining({
      rule: 'new_user_high_amount',
      severity: 'warning'
    }));
  });

  test('should flag probe amount < 2 Rupees for existing user', () => {
    const context = {
      amount: 150, // ₹1.50
      userMetadata: {},
      isNewUser: false
    };
    const flags = amountRules.evaluate(context);
    expect(flags).toContainEqual(expect.objectContaining({
      rule: 'probe_amount',
      severity: 'warning'
    }));
  });

  // This test expects the extreme amount spike rule (multiplier > 10) to trigger.
  // Under the shadowed implementation, this test will FAIL because the check for >5 consumes it.
  test('should flag extreme amount spike (>10x avg) with critical severity', () => {
    const context = {
      amount: 1200000, // ₹12,000
      userMetadata: {
        avgTransactionAmount: 100000 // ₹1,000 (multiplier is 12x)
      },
      isNewUser: false
    };
    const flags = amountRules.evaluate(context);
    
    // We expect extreme_amount_spike to be triggered
    const extremeFlag = flags.find(f => f.rule === 'extreme_amount_spike');
    expect(extremeFlag).toBeDefined();
    expect(extremeFlag.severity).toBe('critical');
  });
});

describe('Frequency Rules', () => {
  test('should flag rapid fire transaction < 2 minutes apart', () => {
    const context = {
      timestamp: new Date().toISOString(),
      userMetadata: {
        lastTransactionAt: new Date(Date.now() - 60 * 1000).toISOString(), // 1 minute ago
        totalTransactions: 5
      },
      isNewUser: false
    };
    const flags = frequencyRules.evaluate(context);
    expect(flags).toContainEqual(expect.objectContaining({
      rule: 'rapid_fire_transaction',
      severity: 'critical'
    }));
  });

  test('should flag burst transaction between 2 and 5 minutes apart', () => {
    const context = {
      timestamp: new Date().toISOString(),
      userMetadata: {
        lastTransactionAt: new Date(Date.now() - 4 * 60 * 1000).toISOString(), // 4 minutes ago
        totalTransactions: 5
      },
      isNewUser: false
    };
    const flags = frequencyRules.evaluate(context);
    expect(flags).toContainEqual(expect.objectContaining({
      rule: 'burst_transaction',
      severity: 'warning'
    }));
  });
});

describe('Context Rules', () => {
  test('should flag late night high value transactions', () => {
    // 1:00 AM IST corresponds to e.g. 7:30 PM UTC previous day (UTC + 5:30)
    // Let's construct a date where hour in IST is 1 AM.
    const date = new Date();
    date.setUTCHours(19, 30, 0, 0); // 19:30 UTC + 5:30 = 1:00 AM IST
    
    const context = {
      amount: 600000, // ₹6,000
      timestamp: date.toISOString()
    };
    const flags = contextRules.evaluate(context);
    expect(flags).toContainEqual(expect.objectContaining({
      rule: 'late_night_high_value',
      severity: 'warning'
    }));
  });
});

describe('Device Rules', () => {
  test('should flag missing device info with info severity', () => {
    const context = {};
    const flags = deviceRules.evaluate(context);
    expect(flags).toContainEqual(expect.objectContaining({
      rule: 'missing_device_info',
      severity: 'info',
    }));
  });

  test('should flag rooted/jailbroken devices with critical severity', () => {
    const context = {
      deviceInfo: { isRooted: true },
    };
    const flags = deviceRules.evaluate(context);
    expect(flags).toContainEqual(expect.objectContaining({
      rule: 'compromised_device',
      severity: 'critical',
    }));
  });

  test('should flag emulator devices with warning severity', () => {
    const context = {
      deviceInfo: { isEmulator: true },
    };
    const flags = deviceRules.evaluate(context);
    expect(flags).toContainEqual(expect.objectContaining({
      rule: 'emulator_device',
      severity: 'warning',
    }));
  });

  test('should flag outdated OS versions with warning severity', () => {
    const androidContext = {
      deviceInfo: { os: { name: 'Android', version: '7.1.1' } },
    };
    const iosContext = {
      deviceInfo: { os: { name: 'iOS', version: '11.4' } },
    };
    const fineContext = {
      deviceInfo: { os: { name: 'Android', version: '12.0.0' } },
    };

    expect(deviceRules.evaluate(androidContext)).toContainEqual(expect.objectContaining({
      rule: 'outdated_os',
      severity: 'warning',
    }));
    expect(deviceRules.evaluate(iosContext)).toContainEqual(expect.objectContaining({
      rule: 'outdated_os',
      severity: 'warning',
    }));
    expect(deviceRules.evaluate(fineContext)).not.toContainEqual(expect.objectContaining({
      rule: 'outdated_os',
    }));
  });
});
