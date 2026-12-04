import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, Clock, Gavel, UploadCloud, X } from 'lucide-react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { getJob, getProvider, createDispute, getDisputes, fmt } from '../../store';
import { useToast } from '../../context/ToastContext';
import TopBar from '../../components/TopBar';

const CATEGORIES = [
  { id: 'wrong_diagnosis', label: 'Wrong Diagnosis', desc: 'Diagnosis was incorrect or unnecessary parts replaced' },
  { id: 'unexpected_charge', label: 'Unexpected Charge', desc: 'Billed amount exceeded approved quote or visiting fee' },
  { id: 'damage', label: 'Property Damage', desc: 'Appliance or home property was damaged during service' },
  { id: 'poor_repair', label: 'Poor / Failed Repair', desc: 'The issue recurred immediately or was not fixed' },
  { id: 'no_show', label: 'Provider No-Show', desc: 'Specialist did not arrive at the scheduled time' },
  { id: 'other', label: 'Other Issue', desc: 'Professional misconduct or other complaints' },
];

export default function Dispute() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const job = getJob(jobId);
  const prov = job ? getProvider(job.providerId) : null;

  const existingDisputes = getDisputes({ jobId });
  const existing = existingDisputes[0];

  const [category, setCategory] = useState(CATEGORIES[0].id);
  const [description, setDescription] = useState('');
  const [evidence, setEvidence] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!job) navigate('/history', { replace: true });
  }, [job, navigate]);

  if (!job) return null;

  function handlePhotoUpload(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = ev => {
        if (ev.target?.result) {
          setEvidence(prev => [...prev, {
            name: file.name,
            url: ev.target.result,
            at: Date.now()
          }]);
        }
      };
      reader.readAsDataURL(file);
    });
    toast.success(`${files.length} photo(s) added.`);
  }

  function removePhoto(idx) {
    setEvidence(prev => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!description.trim()) {
      setError('Please provide details regarding the problem.');
      return;
    }

    setSubmitting(true);
    await new Promise(r => setTimeout(r, 500));

    createDispute({
      jobId: job.id,
      category,
      description: description.trim(),
      evidence,
    });

    setSubmitting(false);
    toast.success('Dispute submitted. FixMate Trust & Safety team is reviewing it.');
    navigate(`/job/${job.id}`);
  }

  const existingCategoryLabel = existing
    ? (CATEGORIES.find(c => c.id === existing.category)?.label || existing.category)
    : '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '100%' }}>
      <TopBar title={existing ? 'Dispute Status' : 'Report a Problem'} back backTo={`/job/${jobId}`} />

      <div className="body screen-enter" style={{ paddingBottom: 32 }}>
        {existing ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Banner
              status={existing.status === 'resolved' ? 'success' : 'warning'}
              icon={existing.status === 'resolved' ? <CheckCircle2 size={18} /> : <Clock size={18} />}
              title={existing.status === 'resolved' ? 'Dispute Resolved' : 'Dispute Under Investigation'}
              description={`Ticket ${existing.id} · Filed on ${existing.date} · Category: ${existingCategoryLabel}`}
            />

            {existing.resolution && (
              <Card padding={3} variant="muted" elevation="none">
                <Heading level={4} style={{ margin: '0 0 6px', fontSize: 13 }}>Resolution</Heading>
                <Text size="sm" display="block">{existing.resolution}</Text>
                {existing.resolutionAction === 'reassigned_24h' && (
                  <div style={{ marginTop: 10 }}>
                    <Button
                      variant="primary"
                      size="sm"
                      label="View Reassigned Specialist & Fresh OTP"
                      onClick={() => navigate(`/tracking/${job.id}`)}
                    />
                  </div>
                )}
              </Card>
            )}

            <Card padding={3} elevation="low">
              <Heading level={4} style={{ margin: '0 0 8px', fontSize: 13 }}>Your Statement</Heading>
              <Text size="sm" display="block" style={{ lineHeight: 1.5 }}>{existing.description}</Text>
              {existing.evidence && existing.evidence.length > 0 && (
                <>
                  <Divider style={{ margin: '12px 0' }} />
                  <Text type="supporting" size="xs" weight="semibold" display="block" style={{ marginBottom: 6 }}>
                    Attached Evidence ({existing.evidence.length})
                  </Text>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {existing.evidence.map((p, i) => (
                      <img
                        key={i}
                        src={p.url}
                        alt="Evidence"
                        style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)' }}
                      />
                    ))}
                  </div>
                </>
              )}
            </Card>

            <Button
              variant="secondary"
              width="100%"
              label="Back to Job Details"
              onClick={() => navigate(`/job/${job.id}`)}
            />
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Card padding={3} elevation="low">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div style={{ minWidth: 0 }}>
                  <Text weight="bold" size="sm" display="block">{job.item}</Text>
                  <Text type="supporting" size="xs" hasTabularNumbers display="block">
                    Provider: {prov?.name || 'Assigned Provider'} · {fmt(job.total)}
                  </Text>
                </div>
                <Badge variant="info" label={job.status} />
              </div>
            </Card>

            <div>
              <p className="section-title" style={{ marginBottom: 8 }}>Select Issue Category</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {CATEGORIES.map(c => {
                  const selected = category === c.id;
                  return (
                    <label key={c.id} style={{ cursor: 'pointer', display: 'block' }}>
                      <Card padding={2.5} variant={selected ? 'blue' : 'default'} elevation="low">
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                          <input
                            type="radio"
                            name="disputeCategory"
                            checked={selected}
                            onChange={() => setCategory(c.id)}
                            style={{ marginTop: 3 }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <Text size="sm" weight="bold" display="block">{c.label}</Text>
                            <Text type="supporting" size="xs" display="block">{c.desc}</Text>
                          </div>
                        </div>
                      </Card>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="dispDesc">Explain What Happened</label>
              <textarea
                id="dispDesc"
                placeholder="Please describe the issue in detail. What did the provider do or fail to do? Include timestamps or part details if applicable."
                value={description}
                onChange={e => { setDescription(e.target.value); setError(''); }}
                className={error ? 'err' : ''}
                style={{ minHeight: 100 }}
              />
              {error && <p className="field-err">{error}</p>}
            </div>

            <div className="field" style={{ marginBottom: 0 }}>
              <label>Supporting Evidence / Photos</label>
              <ClickableCard
                padding={3}
                variant="muted"
                elevation="none"
                onClick={() => document.getElementById('dispPhotoInput')?.click()}
                style={{ width: '100%', textAlign: 'center', borderStyle: 'dashed' }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <UploadCloud size={26} style={{ color: 'var(--blue)' }} />
                  <Text type="supporting" size="xs">
                    Attach photos of incomplete work, invoice mismatch, or damage
                  </Text>
                </div>
              </ClickableCard>
              <input
                id="dispPhotoInput"
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={handlePhotoUpload}
              />

              {evidence.length > 0 && (
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
                  {evidence.map((p, i) => (
                    <div key={i} style={{ position: 'relative', width: 68, height: 68 }}>
                      <img
                        src={p.url}
                        alt="Evidence thumbnail"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)' }}
                      />
                      <button
                        type="button"
                        aria-label="Remove evidence photo"
                        onClick={() => removePhoto(i)}
                        style={{
                          position: 'absolute',
                          top: -6,
                          right: -6,
                          width: 20,
                          height: 20,
                          borderRadius: '50%',
                          background: 'var(--red)',
                          color: '#fff',
                          border: 'none',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              width="100%"
              isLoading={submitting}
              icon={<Gavel size={18} />}
              label={submitting ? 'Submitting Dispute...' : 'Submit to Trust & Safety Team'}
            />
          </form>
        )}
      </div>
    </div>
  );
}
