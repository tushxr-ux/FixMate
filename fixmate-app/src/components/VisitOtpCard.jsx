// Visit OTP card (customer side) — shown on ProviderAssigned, Tracking, and JobDetail.
import { Card } from '@astryxdesign/core/Card';
import { Banner } from '@astryxdesign/core/Banner';
import { Badge } from '@astryxdesign/core/Badge';
import { Text } from '@astryxdesign/core/Text';
import { KeyRound, ShieldCheck } from 'lucide-react';

export default function VisitOtpCard({ job }) {
  if (!job?.otp) return null;
  const verified = !!job.otpVerified;

  return (
    <Card
      padding={4}
      variant={verified ? 'green' : 'default'}
      elevation="low"
      style={{ marginBottom: 16 }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>
          <KeyRound size={15} color="var(--blue)" />
          Your visit OTP
        </span>
        <Badge
          variant={verified ? 'success' : 'info'}
          label={verified ? 'Verified' : 'Arrival Code'}
          icon={verified ? <ShieldCheck size={12} /> : undefined}
        />
      </div>

      {verified ? (
        <Banner
          status="success"
          title="OTP verified by provider"
          description="Arrival confirmed — work can begin."
        />
      ) : (
        <>
          <div
            style={{
              fontSize: 32,
              fontWeight: 800,
              letterSpacing: 8,
              fontVariantNumeric: 'tabular-nums',
              color: 'var(--text)',
              textAlign: 'center',
              padding: '8px 0',
              background: 'var(--bg)',
              borderRadius: 10,
              border: '1px solid var(--border)',
              marginBottom: 10,
            }}
          >
            {job.otp}
          </div>
          <Text type="supporting" size="sm" display="block" justify="center">
            Share this OTP with the provider <strong>only when they arrive</strong> to start the work.
          </Text>
        </>
      )}

      <Text
        type="supporting"
        size="xsm"
        display="block"
        justify="center"
        style={{ marginTop: 8, color: 'var(--text-muted)' }}
      >
        In-app verification code — not sent by SMS.
      </Text>
    </Card>
  );
}
