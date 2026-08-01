// ============================================
// PayFlux AI - Device Rules
// backend/src/intelligence/rules/device.rules.js
// ============================================
// Flags suspicious client devices or environments.

const name = 'device_rules';

/**
 * Evaluate device-based rules.
 * @param {object} context - { amount, userMetadata, deviceInfo }
 * @returns {Array<{ rule, message, severity }>}
 */
function evaluate(context) {
  const flags = [];
  const { deviceInfo } = context;

  // Rule 1: Missing device information
  if (!deviceInfo) {
    flags.push({
      rule: 'missing_device_info',
      message: 'Payment request processed without verified client device details',
      severity: 'info',
    });
    return flags;
  }

  // Rule 2: Rooted or jailbroken device (critical security risk)
  if (deviceInfo.isRooted || deviceInfo.isJailbroken) {
    flags.push({
      rule: 'compromised_device',
      message: 'Transaction initiated from a rooted or jailbroken device',
      severity: 'critical',
    });
  }

  // Rule 3: Emulator detection
  if (deviceInfo.isEmulator) {
    flags.push({
      rule: 'emulator_device',
      message: 'Transaction initiated from a device emulator',
      severity: 'warning',
    });
  }

  // Rule 4: Outdated operating system
  if (deviceInfo.os) {
    const osName = deviceInfo.os.name ? deviceInfo.os.name.toLowerCase() : '';
    const osVersion = parseFloat(deviceInfo.os.version);

    if (osName.includes('android') && osVersion < 8.0) {
      flags.push({
        rule: 'outdated_os',
        message: `Outdated Android version ${deviceInfo.os.version} detected`,
        severity: 'warning',
      });
    } else if (osName.includes('ios') && osVersion < 12.0) {
      flags.push({
        rule: 'outdated_os',
        message: `Outdated iOS version ${deviceInfo.os.version} detected`,
        severity: 'warning',
      });
    }
  }

  return flags;
}

module.exports = { name, evaluate };
