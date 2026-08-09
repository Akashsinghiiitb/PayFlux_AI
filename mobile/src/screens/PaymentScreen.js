// ============================================
// PayFlux AI - Payment Screen
// mobile/src/screens/PaymentScreen.js
// ============================================

import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, ScrollView, Platform, Modal, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useAuth } from '../hooks/useAuth';
import { usePayment } from '../hooks/usePayment';
import { useQueue } from '../hooks/useQueue';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import IntelligenceBanner from '../components/IntelligenceBanner';
import Button from '../components/Button';
import { COLORS, SIZES, SHADOWS } from '../theme';

// Safe load of react-native-razorpay to prevent crashes in non-native environments (Expo Go / Web)
let RazorpayCheckout = null;
try {
  const RazorpayModule = require('react-native-razorpay');
  RazorpayCheckout = RazorpayModule.default || RazorpayModule;
} catch (e) {
  // Safe silent fallback
}

export default function PaymentScreen() {
  const { user } = useAuth();
  const { createNewOrder, verifyCurrentPayment, isLoading } = usePayment();
  const { addPaymentToQueue } = useQueue();
  const { isConnected } = useNetworkStatus();

  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [intelligence, setIntelligence] = useState(null);
  const [showSimulator, setShowSimulator] = useState(false);
  const [simulatorOrder, setSimulatorOrder] = useState(null);
  const [isVerifying, setIsVerifying] = useState(false);

  async function handlePayment() {
    const amountNum = parseFloat(amount);
    if (!amountNum || amountNum < 1) {
      Alert.alert('Error', 'Please enter a valid amount (minimum ₹1)');
      return;
    }

    const amountPaise = Math.round(amountNum * 100);

    // 1. Offline Logic
    if (!isConnected) {
      await addPaymentToQueue({
        amount: amountPaise,
        currency: 'INR',
        description: description || 'Offline Payment',
      });
      Alert.alert('Queued ✅', `Payment of ₹${amountNum} added to offline queue.`);
      setAmount('');
      setDescription('');
      return;
    }

    // 2. Online Razorpay / Simulator Flow
    try {
      const response = await createNewOrder({
        amount: amountPaise,
        description: description || 'Payment',
      });

      const orderData = response.data;
      if (orderData?.intelligence) {
        setIntelligence(orderData.intelligence);
      }

      // Check if native Razorpay Checkout is available AND not using placeholder keys
      const isNativeAvailable = RazorpayCheckout && typeof RazorpayCheckout.open === 'function';
      const isPlaceholderKey = !orderData?.keyId || orderData.keyId === 'rzp_test_xxxxxxxxxxxx';

      if (isNativeAvailable && !isPlaceholderKey && Platform.OS !== 'web') {
        // Run real Razorpay checkout
        const options = {
          description: description || 'Payment',
          image: 'https://images.unsplash.com/photo-1616077168712-fc6c788bc4ee?w=100&h=100&fit=crop',
          currency: orderData.currency || 'INR',
          key: orderData.keyId,
          amount: orderData.amount.toString(),
          name: 'PayFlux AI',
          order_id: orderData.orderId,
          prefill: {
            email: user?.email || '',
            contact: user?.phone || '',
            name: user?.name || ''
          },
          theme: { color: COLORS.primary }
        };

        RazorpayCheckout.open(options)
          .then(async (data) => {
            try {
              setIsVerifying(true);
              await verifyCurrentPayment({
                razorpay_order_id: data.razorpay_order_id,
                razorpay_payment_id: data.razorpay_payment_id,
                razorpay_signature: data.razorpay_signature,
              });
              Alert.alert('Payment Captured 🎉', 'Your payment has been successfully captured and verified.');
              setAmount('');
              setDescription('');
            } catch (e) {
              Alert.alert('Verification Failed', e.message);
            } finally {
              setIsVerifying(false);
            }
          })
          .catch((err) => {
            Alert.alert('Payment Cancelled', err.description || 'Payment process cancelled.');
          });
      } else {
        // Fallback to Checkout Simulator Modal (Expo Go, Web, or placeholder keys)
        setSimulatorOrder(orderData);
        setShowSimulator(true);
      }
    } catch (error) {
      Alert.alert('Payment Failed', error.message);
    }
  }

  async function handleSimulateSuccess() {
    if (!simulatorOrder) return;
    setIsVerifying(true);
    try {
      const mockPaymentId = `pay_mock_${Math.random().toString(36).slice(2, 11)}`;
      await verifyCurrentPayment({
        razorpay_order_id: simulatorOrder.orderId,
        razorpay_payment_id: mockPaymentId,
        razorpay_signature: 'mock_signature',
      });
      Alert.alert('Payment Captured 🎉', 'Simulated payment succeeded and verified successfully.');
      setShowSimulator(false);
      setSimulatorOrder(null);
      setAmount('');
      setDescription('');
    } catch (e) {
      Alert.alert('Verification Failed', e.message);
    } finally {
      setIsVerifying(false);
    }
  }

  function handleSimulateCancel() {
    Alert.alert('Payment Cancelled', 'Simulated checkout process was cancelled.');
    setShowSimulator(false);
    setSimulatorOrder(null);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {!isConnected && (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineText}>📡 Offline mode — payment will be queued</Text>
        </View>
      )}

      <Text style={styles.title}>New Payment</Text>

      <Text style={styles.label}>Amount (₹)</Text>
      <TextInput
        style={styles.input}
        placeholder="0.00"
        placeholderTextColor={COLORS.textMuted}
        value={amount}
        onChangeText={setAmount}
        keyboardType="numeric"
      />

      <Text style={styles.label}>Description (optional)</Text>
      <TextInput
        style={[styles.input, styles.descInput]}
        placeholder="What's this payment for?"
        placeholderTextColor={COLORS.textMuted}
        value={description}
        onChangeText={setDescription}
      />

      {intelligence && <IntelligenceBanner data={intelligence} />}

      <Button
        title={isConnected ? '💳 Pay Now' : '📥 Queue Payment'}
        onPress={handlePayment}
        loading={isLoading || isVerifying}
        variant={isConnected ? 'primary' : 'secondary'}
      />

      {/* Checkout Simulator Modal */}
      <Modal
        visible={showSimulator}
        transparent={true}
        animationType="slide"
        onRequestClose={handleSimulateCancel}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalBadge}>🔌 Sandbox Mode</Text>
              <Text style={styles.modalTitle}>Checkout Simulator</Text>
              <Text style={styles.modalSubtitle}>PayFlux AI Secure Checkout</Text>
            </View>

            <View style={styles.modalBody}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Merchant</Text>
                <Text style={styles.detailValue}>PayFlux AI</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Order ID</Text>
                <Text style={styles.detailValue}>{simulatorOrder?.orderId}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Amount</Text>
                <Text style={[styles.detailValue, styles.amountText]}>
                  ₹{(simulatorOrder?.amount / 100).toFixed(2)}
                </Text>
              </View>

              {simulatorOrder?.intelligence && (
                <View style={styles.intelligenceBox}>
                  <Text style={styles.intelligenceTitle}>🧠 Pre-Payment Intelligence</Text>
                  <View style={styles.intelRow}>
                    <Text style={styles.intelLabel}>Risk Score:</Text>
                    <Text style={styles.intelValue}>{simulatorOrder.intelligence.riskScore || 0}</Text>
                  </View>
                  <View style={styles.intelRow}>
                    <Text style={styles.intelLabel}>Risk Level:</Text>
                    <Text style={[styles.intelValue, { color: simulatorOrder.intelligence.riskLevel === 'low' ? COLORS.success : COLORS.warning }]}>
                      {simulatorOrder.intelligence.riskLevel?.toUpperCase()}
                    </Text>
                  </View>
                </View>
              )}

              <Text style={styles.simulatorWarning}>
                This simulator runs because you are using Expo Go or Web, or placeholder Razorpay keys are active.
              </Text>
            </View>

            <View style={styles.modalFooter}>
              {isVerifying ? (
                <ActivityIndicator color={COLORS.primary} size="large" />
              ) : (
                <>
                  <TouchableOpacity
                    style={[styles.simButton, styles.successButton]}
                    onPress={handleSimulateSuccess}
                  >
                    <Text style={styles.simButtonText}>💳 Pay Successfully</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.simButton, styles.cancelButton]}
                    onPress={handleSimulateCancel}
                  >
                    <Text style={styles.simButtonText}>❌ Cancel Checkout</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SIZES.lg },
  offlineBanner: { backgroundColor: COLORS.warning + '30', padding: SIZES.sm, borderRadius: SIZES.radiusSm, marginBottom: SIZES.md },
  offlineText: { color: COLORS.warning, textAlign: 'center', fontWeight: '600' },
  title: { fontSize: SIZES.title, fontWeight: '700', color: COLORS.textPrimary, marginBottom: SIZES.lg },
  label: { fontSize: SIZES.body, color: COLORS.textSecondary, marginBottom: SIZES.xs, fontWeight: '500' },
  input: {
    backgroundColor: COLORS.surface, borderRadius: SIZES.radiusSm, padding: SIZES.md,
    color: COLORS.textPrimary, fontSize: SIZES.heading, marginBottom: SIZES.md,
  },
  descInput: { fontSize: SIZES.bodyLg },

  // Simulator Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 14, 26, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.md,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusLg,
    padding: SIZES.lg,
    ...SHADOWS.medium,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: SIZES.lg,
  },
  modalBadge: {
    backgroundColor: COLORS.warning + '20',
    color: COLORS.warning,
    fontSize: SIZES.caption,
    fontWeight: '700',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: SIZES.radiusFull,
    overflow: 'hidden',
    marginBottom: SIZES.sm,
  },
  modalTitle: {
    fontSize: SIZES.heading,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: SIZES.caption,
    color: COLORS.textSecondary,
  },
  modalBody: {
    marginBottom: SIZES.lg,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SIZES.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLight,
  },
  detailLabel: {
    color: COLORS.textSecondary,
    fontSize: SIZES.body,
  },
  detailValue: {
    color: COLORS.textPrimary,
    fontWeight: '600',
    fontSize: SIZES.body,
  },
  amountText: {
    fontSize: SIZES.bodyLg,
    color: COLORS.accent,
  },
  intelligenceBox: {
    backgroundColor: COLORS.surfaceLight,
    borderRadius: SIZES.radiusSm,
    padding: SIZES.md,
    marginTop: SIZES.md,
  },
  intelligenceTitle: {
    fontSize: SIZES.body,
    fontWeight: '700',
    color: COLORS.primaryLight,
    marginBottom: SIZES.xs,
  },
  intelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  intelLabel: {
    color: COLORS.textSecondary,
    fontSize: SIZES.caption,
  },
  intelValue: {
    color: COLORS.textPrimary,
    fontWeight: '600',
    fontSize: SIZES.caption,
  },
  simulatorWarning: {
    color: COLORS.textMuted,
    fontSize: SIZES.caption,
    textAlign: 'center',
    marginTop: SIZES.md,
    lineHeight: 16,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: SIZES.md,
    justifyContent: 'center',
  },
  simButton: {
    flex: 1,
    paddingVertical: SIZES.md,
    borderRadius: SIZES.radiusSm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successButton: {
    backgroundColor: COLORS.success,
  },
  cancelButton: {
    backgroundColor: COLORS.error,
  },
  simButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: SIZES.body,
  },
});
