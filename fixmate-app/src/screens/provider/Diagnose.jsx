import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowRight, Camera, Sparkles, X } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Text } from '@astryxdesign/core/Text';
import { getJob, saveJob } from '../../store';
import { useToast } from '../../context/ToastContext';
import TopBar from '../../components/TopBar';

const GEMINI_KEY = import.meta.env.VITE_GEMINI_KEY;

async function askGemini(reportedIssue, item, observation) {
  if (!GEMINI_KEY) throw new Error('No API key configured');
  const prompt = [
    `You are an expert automotive/appliance mechanic assistant.`,
    `Vehicle/Item: ${item}`,
    `Customer reported issue: ${reportedIssue}`,
    observation ? `Mechanic's initial observation: ${observation}` : '',
    ``,
    `In 2-3 concise sentences, provide a professional diagnosis: root cause, affected component, and the most likely repair action needed.`,
    `Keep it factual, jargon-appropriate for a mechanic, and avoid disclaimers.`,
  ].filter(Boolean).join('\n');

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      signal: AbortSignal.timeout(15000),
    }
  );
  if (!res.ok) throw new Error(`Gemini error ${res.status}`);
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
}

export default function Diagnose() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const job = getJob(jobId);

  const [diagnosis, setDiagnosis] = useState(job?.diagnosis || '');
  const [notes, setNotes] = useState(job?.diagnosisNotes || '');
  const [photos, setPhotos] = useState(job?.evidence || []);
  // Before condition: provider-recorded state of the item BEFORE repair
  // (short note + one photo). Shown to the customer read-only on
  // JobDetail; never presented as verified by FixMate.
  const [beforeNote, setBeforeNote] = useState(job?.conditionBefore?.note || '');
  const [beforePhoto, setBeforePhoto] = useState(job?.conditionBefore?.photoUrl || '');
  const [error, setError] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  async function handleAiSuggest() {
    setAiLoading(true);
    try {
      const suggestion = await askGemini(job.issue, job.item, diagnosis);
      if (suggestion) {
        setDiagnosis(suggestion);
        setError('');
        toast.success('AI diagnosis suggestion applied — review and edit as needed.');
      } else {
        toast.warn('AI returned an empty response. Try again.');
      }
    } catch (e) {
      toast.warn('AI suggestion failed — ' + (e.message?.includes('key') ? 'check your Gemini API key.' : 'check internet connection.'));
    } finally {
      setAiLoading(false);
    }
  }

  if (!job) { navigate('/provider'); return null; }

  // Strict OTP gate: diagnosis must not open until the provider has updated & verified the customer's OTP.
  if (job.otp && !job.otpVerified) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '100%' }}>
        <TopBar title="Diagnosis & Evidence" back backTo={`/provider/job/${jobId}`} />
        <div className="body screen-enter" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Banner
            status="warning"
            title="Visit OTP required before diagnosis"
            description="Enter and verify the customer's 4-digit Visit OTP on the job screen first to unlock inspection diagnosis."
          />
          <Button
            variant="primary"
            width="100%"
            label="Go Back & Verify OTP"
            onClick={() => navigate(`/provider/job/${jobId}`)}
          />
        </div>
      </div>
    );
  }

  function handlePhotoUpload(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = ev => {
        if (ev.target?.result) {
          setPhotos(prev => [...prev, {
            type: 'diagnosis',
            name: file.name,
            url: ev.target.result,
            at: Date.now()
          }]);
        }
      };
      reader.readAsDataURL(file);
    });
    toast.success(`${files.length} photo(s) attached.`);
  }

  function removePhoto(idx) {
    setPhotos(prev => prev.filter((_, i) => i !== idx));
  }

  function handleBeforePhotoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => { if (ev.target?.result) setBeforePhoto(ev.target.result); };
    reader.readAsDataURL(file);
    toast.success('Before-condition photo attached.');
  }

  function handleNext() {
    if (!diagnosis.trim()) { setError('Please enter your diagnosis findings.'); return; }
    const updated = {
      ...job,
      status: 'diagnosing',
      diagnosis: diagnosis.trim(),
      diagnosisNotes: notes.trim(),
      evidence: photos,
      // Only store the record when the provider actually recorded
      // something; an empty block must not create an empty record.
      ...(beforeNote.trim() || beforePhoto
        ? { conditionBefore: { note: beforeNote.trim(), photoUrl: beforePhoto, at: Date.now() } }
        : {}),
    };
    saveJob(updated);
    toast.success('Diagnosis and evidence saved.');
    navigate(`/provider/quote/${job.id}`);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '100%' }}>
      <TopBar title="Diagnosis & Evidence" back backTo={`/provider/job/${jobId}`} />

      <div className="body screen-enter" style={{ paddingBottom: 32, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Card padding={3} elevation="low">
          <Text size="sm" weight="bold" display="block">{job.item}</Text>
          <Text type="supporting" size="xs" display="block" style={{ marginTop: 4 }}>
            Reported Issue: {job.issue}
          </Text>
          <Text type="supporting" size="xs" display="block" style={{ marginTop: 4 }}>
            Location: {job.location?.address || 'Customer premise'}
          </Text>
        </Card>

        <div className="field" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6, gap: 8 }}>
            <label htmlFor="diagText" style={{ margin: 0 }}>What did you find? (Customer Visible)</label>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              isLoading={aiLoading}
              icon={<Sparkles size={14} />}
              label={aiLoading ? 'Thinking...' : 'AI Suggest'}
              tooltip="Ask Gemini AI for a diagnosis suggestion"
              onClick={handleAiSuggest}
            />
          </div>
          <textarea
            id="diagText"
            placeholder="Describe the root cause clearly (e.g. Capacitor blown, drain pipe choked, refrigerant gas leak). Or tap AI Suggest above."
            value={diagnosis}
            onChange={e => { setDiagnosis(e.target.value); setError(''); }}
            className={error ? 'err' : ''}
            style={{ minHeight: 90 }}
          />
          {error && <p className="field-err">{error}</p>}
          {GEMINI_KEY && (
            <Text type="supporting" size="xs" display="block" style={{ marginTop: 4, lineHeight: 1.4 }}>
              AI suggestions are generated by Gemini and should be reviewed before saving.
            </Text>
          )}
        </div>

        <div className="field" style={{ marginBottom: 0 }}>
          <label>Diagnosis / Problem Photos (Before Repair)</label>
          <ClickableCard
            padding={3}
            variant="muted"
            elevation="none"
            onClick={() => document.getElementById('diagPhotoInput')?.click()}
            style={{ width: '100%', textAlign: 'center', borderStyle: 'dashed' }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <Camera size={24} style={{ color: 'var(--blue)' }} />
              <Text type="supporting" size="xs">
                Click to take or upload photos of the damaged part
              </Text>
            </div>
          </ClickableCard>
          <input
            id="diagPhotoInput"
            type="file"
            accept="image/*"
            multiple
            style={{ display: 'none' }}
            onChange={handlePhotoUpload}
          />

          {photos.length > 0 && (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
              {photos.map((p, i) => (
                <div key={i} style={{ position: 'relative', width: 72, height: 72 }}>
                  <img
                    src={p.url}
                    alt="Diagnosis evidence"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)' }}
                  />
                  <button
                    type="button"
                    aria-label="Remove photo"
                    onClick={e => { e.stopPropagation(); removePhoto(i); }}
                    style={{
                      position: 'absolute', top: -6, right: -6, width: 20, height: 20,
                      borderRadius: '50%', background: 'var(--red)', color: '#fff',
                      border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor="beforeNote">Before condition (provider-recorded)</label>
          <textarea
            id="beforeNote"
            placeholder="e.g. Outer body scratched near the vent, one screw missing, dust build-up inside."
            value={beforeNote}
            onChange={e => setBeforeNote(e.target.value)}
            style={{ minHeight: 60 }}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
              {beforePhoto ? 'Change before photo' : 'Attach before photo'}
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleBeforePhotoUpload} />
            </label>
            {beforePhoto && (
              <>
                <img src={beforePhoto} alt="Before condition" style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 4, border: '1px solid var(--border)' }} />
                <button type="button" onClick={() => setBeforePhoto('')} style={{ border: 'none', background: 'none', color: 'var(--red)', cursor: 'pointer', fontSize: 12 }}>Remove</button>
              </>
            )}
          </div>
          <Text type="supporting" size="xs" display="block" style={{ marginTop: 6 }}>
            Optional, but recommended: protects both sides if condition is disputed later.
          </Text>
        </div>

        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor="diagNotes">Internal notes (Private — for FixMate records)</label>
          <textarea
            id="diagNotes"
            placeholder="Part serial numbers, model number, internal observations, etc."
            value={notes}
            onChange={e => setNotes(e.target.value)}
            style={{ minHeight: 60 }}
          />
        </div>

        <Button
          variant="primary"
          size="lg"
          width="100%"
          endContent={<ArrowRight size={17} />}
          label="Proceed to Build Quote"
          onClick={handleNext}
        />
      </div>
    </div>
  );
}
