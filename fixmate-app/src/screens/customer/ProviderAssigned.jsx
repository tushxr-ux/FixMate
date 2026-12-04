import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, MapPin, Phone, PhoneCall } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { getJob, getProvider, getProviderPhone, ensureVisitOtp, saveConfirmationCall } from '../../store';
import { useToast } from '../../context/ToastContext';
import TopBar from '../../components/TopBar';
import ProviderCard from '../../components/ProviderCard';
import VisitOtpCard from '../../components/VisitOtpCard';

export default function ProviderAssigned() {
  const { jobId } = useParams();
  const navigate  = useNavigate();
  const toast     = useToast();
  // Fallback: if this matched/accepted job somehow has no OTP yet,
  // generate one now (once, persisted) instead of showing no OTP area.
  const [job, setJob] = useState(() => ensureVisitOtp(getJob(jobId)));
  const provider      = job ? getProvider(job.providerId) : null;
  const providerPhone = getProviderPhone(provider);
  const telHref       = providerPhone ? `tel:${providerPhone.replace(/[^+\d]/g, '')}` : null;

  useEffect(() => {
    if (!job) navigate('/home', { replace: true });
  }, [job, navigate]);

  if (!job) return null;

  function handleConfirmCall() {
    // §2.2: persist timestamped confirmation call event to job
    saveConfirmationCall(jobId, 'provider');
    const updated = getJob(jobId);
    setJob(updated);
    toast?.ok('Call logged. Confirmation timestamped in job record.');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <TopBar title="Provider assigned" back={false} />

      <div className="body screen-enter" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Banner
          status="success"
          title="Provider confirmed"
          description="You will receive a call to verify your address and visit time."
        />

        <ProviderCard provider={provider} />

        <VisitOtpCard job={job} />

        <Card padding={3} elevation="low">
          <Heading level={4} style={{ margin: '0 0 10px', fontSize: 15 }}>Job summary</Heading>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <Text type="supporting" size="xs" display="block">Item</Text>
              <Text weight="bold">{job.item}</Text>
            </div>
            <div style={{ flex: 2, minWidth: 0 }}>
              <Text type="supporting" size="xs" display="block">Issue</Text>
              <Text weight="semibold">{job.issue}</Text>
            </div>
          </div>

          {job.confirmationCall && (
            <>
              <Divider style={{ margin: '12px 0' }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--green)', fontSize: 13, fontWeight: 600 }}>
                <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                <span>
                  Confirmation call logged at{' '}
                  {new Date(job.confirmationCall.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  {' '}by {job.confirmationCall.confirmedBy}
                </span>
              </div>
            </>
          )}
        </Card>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {telHref ? (
            <a className="btn btn-outline" style={{ textDecoration: 'none' }} href={telHref}>
              <Phone size={16} /> Call provider
            </a>
          ) : (
            <Button
              variant="secondary"
              width="100%"
              isDisabled
              icon={<Phone size={16} />}
              label="Provider phone not available"
            />
          )}

          <Button
            variant="secondary"
            width="100%"
            icon={<PhoneCall size={16} />}
            label="Confirm visit by call"
            onClick={handleConfirmCall}
          />

          <Button
            variant="primary"
            width="100%"
            icon={<MapPin size={16} />}
            label="Track live location"
            onClick={() => navigate(`/tracking/${jobId}`)}
          />
        </div>
      </div>
    </div>
  );
}
