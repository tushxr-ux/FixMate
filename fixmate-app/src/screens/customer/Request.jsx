import { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { Calendar, Camera, CheckCircle2, Clock, MapPin, Search } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Text } from '@astryxdesign/core/Text';
import { createJob, createHold, currentUser, getProvider } from '../../store';
import TopBar from '../../components/TopBar';

// ── Request-draft contract ─────────────────────────────────────
// The draft is the single source of truth for an in-progress request.
// It lives in sessionStorage (keyed per category/item) so it survives:
//  (a) Confirm-location return, (b) TopBar back-button return from
//      LocationPicker (which remounts this screen with no router state),
//  (c) a page refresh. It is cleared ONLY on successful submit.
// Router state is still honoured as a second source, in both shapes:
//  the current contract { forwardState, location } AND the old spread
//  shape { desc, mode, schedAt, photo, location } from LocationPicker.
// A photo preview is COMPRESSED (max 800px, JPEG 0.7) before it is
// stored, so a 3–6 MB phone photo becomes a ~50–150 KB preview instead
// of a ~1.3 MB+ data URL. Uncompressed previews used to accumulate in
// localStorage (one per photo booking, never pruned) until the store
// hit its ~5 MB quota — then the booking write silently failed and
// Matching bounced the customer back to /home ("screen exits after
// attaching a photo"). If compression fails, small files (<= 1 MB)
// fall back to a raw data URL and larger files keep their filename
// only, with a note — the booking itself is never dropped for a photo.
const MAX_PHOTO_DATA_URL_BYTES = 1024 * 1024;

// Downscale an image file to a small JPEG data URL (max 800px on the
// long edge, quality 0.7). Resolves null on any failure so callers can
// fall back instead of crashing the booking flow.
function compressImage(file) {
  return new Promise((resolve) => {
    if (!file.type || !file.type.startsWith('image/')) return resolve(null);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      try {
        const MAX = 800;
        const scale = Math.min(1, MAX / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (!blob) return resolve(null);
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(blob);
        }, 'image/jpeg', 0.7);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  });
}

function draftKey(categoryId, itemName) {
  return `fixmate:request-draft:${categoryId || ''}:${itemName || ''}`;
}

function readDraft(key) {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function Request() {
  const { categoryId, itemName } = useParams();
  const navigate     = useNavigate();
  const routerLoc   = useLocation();
  const [searchParams] = useSearchParams();
  const fileRef      = useRef();

  const key = draftKey(categoryId, itemName);
  // Merge, weakest first: stored draft, then router state (freshest wins).
  // Router state may carry forwardState (current contract) or the fields
  // spread at top level (old LocationPicker shape) — accept both.
  const routerState = routerLoc.state || {};
  const forwarded = routerState.forwardState || routerState;
  const preferredProviderId = searchParams.get('providerId') || routerState.preferredProviderId || null;
  const preferredProvider = preferredProviderId ? getProvider(preferredProviderId) : null;
  const stored = readDraft(key) || {};
  const initial = {
    desc: forwarded.desc ?? stored.desc ?? '',
    mode: forwarded.mode ?? stored.mode ?? 'immediate',
    schedAt: forwarded.schedAt ?? stored.schedAt ?? '',
    photo: forwarded.photo ?? stored.photo ?? null,
    photoDataUrl: forwarded.photoDataUrl ?? stored.photoDataUrl ?? null,
    location: routerState.location ?? stored.location ?? null,
  };

  const [desc, setDesc] = useState(initial.desc);
  const [mode, setMode] = useState(initial.mode);
  const [schedAt, setSchedAt] = useState(initial.schedAt);
  const [photo, setPhoto] = useState(initial.photo);
  const [photoDataUrl, setPhotoDataUrl] = useState(initial.photoDataUrl);
  const [photoNote, setPhotoNote] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Location comes back from LocationPicker via router state, or from
  // the stored draft (covers back-button return and refresh).
  const pickedLocation = routerState.location || stored.location || null;

  // Persist the draft on every change. This is what makes the
  // back-button return work: LocationPicker's TopBar back does
  // navigate(-1) with no state, remounting this screen, which then
  // restores from here instead of from router state.
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify({
        desc, mode, schedAt, photo, photoDataUrl, location: pickedLocation,
      }));
    } catch {
      // Storage full (e.g. a huge photo slipped through): keep the
      // text fields and drop the data-URL rather than losing the draft.
      try {
        sessionStorage.setItem(key, JSON.stringify({
          desc, mode, schedAt, photo, photoDataUrl: null, location: pickedLocation,
        }));
      } catch { /* draft persistence is best-effort */ }
    }
  }, [key, desc, mode, schedAt, photo, photoDataUrl, pickedLocation]);

  const decodedItem = decodeURIComponent(itemName || '');

  async function handlePhoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    setPhoto(file.name);
    setPhotoDataUrl(null);
    setPhotoNote('');
    // Compress first: a phone photo of any size becomes a small preview.
    const compressed = await compressImage(file);
    if (compressed) {
      setPhotoDataUrl(compressed);
      return;
    }
    // Compression failed (non-image file, corrupt data, no canvas):
    // small files still get a raw preview; larger files keep only the
    // filename, and the user is told so — never a silent drop.
    if (file.size <= MAX_PHOTO_DATA_URL_BYTES) {
      const reader = new FileReader();
      reader.onload = () => setPhotoDataUrl(reader.result);
      reader.onerror = () => setPhotoDataUrl(null);
      reader.readAsDataURL(file);
    } else {
      setPhotoNote('Preview could not be stored for this photo — the filename is kept with your booking.');
    }
  }

  function openLocationPicker() {
    navigate('/location-picker', {
      state: {
        nextRoute: `/request/${categoryId}/${itemName}`,
        // Current contract: draft fields nested under forwardState.
        forwardState: { desc, mode, schedAt, photo, photoDataUrl },
      },
    });
  }

  async function handleSubmit() {
    if (!desc.trim()) { setError('Please describe the issue.'); return; }
    setError('');
    setLoading(true);

    await new Promise(r => setTimeout(r, 400));
    const job = createJob({
      category: categoryId,
      item: decodedItem,
      issue: desc.trim(),
      mode,
      scheduledTime: mode === 'scheduled' ? schedAt : null,
      location: pickedLocation,
      preferredProviderId,
      // Photo is stored on the job record (name always, compressed
      // preview when available). It is never uploaded to a server —
      // this app has no backend; the preview lives in localStorage
      // with the job.
      photoName: photo,
      photo: photoDataUrl,
    });

    // §2.1: place ₹100 hold on wallet for scheduled bookings (no-show protection)
    if (job && mode === 'scheduled') {
      const user = currentUser();
      if (user) createHold(user.id, 100, job.id);
    }

    setLoading(false);
    if (!job) {
      // createJob returns null only when the booking could not be
      // persisted at all (e.g. storage full even without the photo) or
      // there is no logged-in user. Say so honestly instead of
      // navigating to a Matching screen that would bounce home.
      setError(currentUser()
        ? 'Booking could not be saved — your device storage may be full. Please try again without a photo.'
        : 'Please log in to book a job.');
      return;
    }
    // Draft is cleared ONLY here, on successful submit.
    try { sessionStorage.removeItem(key); } catch { /* ignore */ }
    navigate(`/matching/${job.id}`);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <TopBar title="Describe the issue" back backTo={preferredProvider ? undefined : `/items/${categoryId}`} />

      <div className="body screen-enter" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {preferredProvider && (
          <Banner
            status="info"
            title={`Direct Booking with ${preferredProvider.name}`}
            description={`Rated ★ ${preferredProvider.rating} (${preferredProvider.totalJobs} jobs) · Technician phone stays private until booking confirmation under FixMate Escrow.`}
          />
        )}

        {/* Issue description */}
        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor="issueDesc">What&apos;s wrong with your {decodedItem.toLowerCase()}?</label>
          <textarea
            id="issueDesc"
            placeholder={`e.g. ${decodedItem} is running but not working properly`}
            value={desc}
            onChange={e => { setDesc(e.target.value); setError(''); }}
            className={error ? 'err' : ''}
          />
          {error && <p className="field-err">{error}</p>}
        </div>

        {/* Photo upload */}
        <div className="field" style={{ marginBottom: 0 }}>
          <label>Photo of the issue (optional)</label>
          <ClickableCard
            padding={2}
            elevation="none"
            variant="muted"
            onClick={() => fileRef.current?.click()}
            style={{ width: '100%' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Camera size={18} style={{ color: photo ? 'var(--green)' : 'var(--blue)', flexShrink: 0 }} />
              <Text size="sm" weight={photo ? 'semibold' : 'medium'} style={{ flex: 1 }}>
                {photo ? photo : 'Attach a photo'}
              </Text>
              {photo && <CheckCircle2 size={17} style={{ color: 'var(--green)', flexShrink: 0 }} />}
            </div>
          </ClickableCard>
          {photoDataUrl && (
            <img
              src={photoDataUrl}
              alt="Attached issue preview"
              style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 8, marginTop: 8, border: '1px solid var(--border)' }}
            />
          )}
          {photoNote && (
            <Text type="supporting" size="xs" display="block" style={{ marginTop: 6 }}>{photoNote}</Text>
          )}
          <input ref={fileRef} type="file" accept="image/*" onChange={handlePhoto} style={{ display: 'none' }} />
        </div>

        {/* Location — tap to open real map */}
        <div className="field" style={{ marginBottom: 0 }}>
          <label>Your location</label>
          <ClickableCard
            padding={2}
            elevation="low"
            variant={pickedLocation ? 'green' : 'default'}
            onClick={openLocationPicker}
            style={{ width: '100%' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <MapPin
                size={18}
                style={{ color: pickedLocation ? 'var(--green)' : 'var(--muted)', flexShrink: 0 }}
              />
              <Text size="sm" style={{ flex: 1, color: pickedLocation ? 'var(--text)' : 'var(--muted)' }}>
                {pickedLocation ? pickedLocation.address : 'Set your location on map'}
              </Text>
              {pickedLocation && <CheckCircle2 size={18} style={{ color: 'var(--green)', flexShrink: 0 }} />}
            </div>
          </ClickableCard>
        </div>

        {/* When */}
        <div className="field" style={{ marginBottom: 0 }}>
          <label>When do you need help?</label>
          <SegmentedControl
            label="When do you need help?"
            value={mode}
            onChange={val => setMode(val)}
            layout="fill"
          >
            <SegmentedControlItem value="immediate" label="Right now" />
            <SegmentedControlItem value="scheduled" label="Schedule" />
          </SegmentedControl>
        </div>

        {mode === 'scheduled' && (
          <Card padding={3} variant="muted">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <Calendar size={15} style={{ color: 'var(--blue)' }} />
              <Text size="xs" weight="semibold">Select Appointment Date</Text>
            </div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              {['Today', 'Tomorrow', 'Day After'].map(d => {
                const isSelected = schedAt.startsWith(d);
                return (
                  <div key={d} style={{ flex: 1 }}>
                    <Button
                      variant={isSelected ? 'primary' : 'secondary'}
                      size="sm"
                      width="100%"
                      label={d}
                      onClick={() => {
                        const currentSlot = schedAt.includes('·') ? schedAt.split('·')[1].trim() : '10:00 AM - 12:00 PM';
                        setSchedAt(`${d} · ${currentSlot}`);
                      }}
                    />
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <Clock size={15} style={{ color: 'var(--blue)' }} />
              <Text size="xs" weight="semibold">Select Time Slot</Text>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
              {[
                '09:00 AM - 11:00 AM',
                '11:00 AM - 01:00 PM',
                '02:00 PM - 04:00 PM',
                '04:00 PM - 06:00 PM',
                '06:00 PM - 08:00 PM',
              ].map(slot => {
                const isSlotSelected = schedAt.includes(slot);
                return (
                  <ClickableCard
                    key={slot}
                    padding={1.5}
                    variant={isSlotSelected ? 'blue' : 'default'}
                    elevation="none"
                    onClick={() => {
                      const currentDate = schedAt.includes('·') ? schedAt.split('·')[0].trim() : 'Tomorrow';
                      setSchedAt(`${currentDate} · ${slot}`);
                    }}
                    style={{ textAlign: 'center' }}
                  >
                    <Text
                      size="xs"
                      weight={isSlotSelected ? 'bold' : 'medium'}
                      hasTabularNumbers
                      justify="center"
                      style={{ color: isSlotSelected ? 'var(--blue)' : 'var(--text)' }}
                    >
                      {slot}
                    </Text>
                  </ClickableCard>
                );
              })}
            </div>
            {schedAt && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--blue)', marginTop: 4 }}>
                <CheckCircle2 size={15} />
                <Text size="xs" weight="semibold" hasTabularNumbers style={{ color: 'var(--blue)' }}>
                  Selected slot: {schedAt}
                </Text>
              </div>
            )}
          </Card>
        )}

        <Banner
          status="info"
          title={mode === 'immediate' ? '₹50 visiting fee on dispatch' : '₹100 commitment hold'}
          description={
            mode === 'immediate'
              ? 'Applied once a provider is dispatched. No charge until then.'
              : 'Illustrative wallet hold for scheduled slots. Automatically released if technician cancels or fails to arrive.'
          }
        />

        <Button
          variant="primary"
          size="lg"
          width="100%"
          isLoading={loading}
          icon={<Search size={18} />}
          label={loading ? 'Finding a provider…' : 'Find a provider'}
          onClick={handleSubmit}
        />
      </div>
    </div>
  );
}
