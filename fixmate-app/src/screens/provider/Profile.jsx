import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  Bell,
  CheckCircle2,
  Clock,
  FileText,
  LogOut,
  Plus,
  Radar,
  ShieldCheck,
  Star,
  Wrench,
} from 'lucide-react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Switch } from '@astryxdesign/core/Switch';
import { Text } from '@astryxdesign/core/Text';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  PROVIDER_SKILL_SUGGESTIONS,
  getJobs,
  getNotifs,
  getProviderByUser,
  getProviderFlags,
  getProviders,
  getUserById,
  saveProvider,
  updateProviderCapabilities,
} from '../../store';
import BottomTabs from '../../components/BottomTabs';

export default function ProviderProfilePage() {
  const { user, logout, login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const prov = user ? getProviderByUser(user.id) : null;
  const [avail, setAvail] = useState(prov?.available ?? false);
  const [radius, setRadius] = useState(prov?.serviceRadius || 5);
  const [specialtyInput, setSpecialtyInput] = useState(prov?.specialty || '');
  const [servicesInput, setServicesInput] = useState(prov?.servicesProvided || '');
  const [skillsList, setSkillsList] = useState(prov?.specialties || []);
  const [customSkill, setCustomSkill] = useState('');
  const [, forceUpdate] = useState(0);

  const activeFlags = prov ? getProviderFlags(prov.id).filter(f => f.status !== 'dismissed') : [];
  const notifs = user ? getNotifs(user.id) : [];

  function toggleAvail(checked) {
    if (!prov) return;
    saveProvider({ ...prov, available: checked });
    setAvail(checked);
    toast(checked ? 'You are now available for jobs.' : 'You are now offline.', checked ? 'ok' : '');
  }

  function handleSaveRadius(val) {
    const num = Number(val);
    setRadius(num);
    if (!prov) return;
    saveProvider({ ...prov, serviceRadius: num });
    toast.info(`Service radius set to ${num} km`);
  }

  function handleDocUpload(e, type) {
    const file = e.target.files?.[0];
    if (!file || !prov) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const dataUrl = ev.target?.result || '';
      if (type === 'id') {
        saveProvider({ ...prov, idVerified: true, idDocUrl: dataUrl });
        toast.success('Identity document uploaded and verified.');
      } else {
        saveProvider({ ...prov, bizVerified: true, bizDocUrl: dataUrl });
        toast.success('Trade/Business document uploaded and verified.');
      }
      forceUpdate(n => n + 1);
    };
    reader.readAsDataURL(file);
  }

  function toggleSkill(skill) {
    setSkillsList(prev => (prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill]));
  }

  function handleAddCustomSkill() {
    const clean = customSkill.trim();
    if (!clean) return;
    if (!skillsList.includes(clean)) setSkillsList(prev => [...prev, clean]);
    setCustomSkill('');
  }

  function handleSaveCapabilities(e) {
    e.preventDefault();
    if (!prov) return;
    updateProviderCapabilities(prov.id, {
      specialty: specialtyInput,
      servicesProvided: servicesInput,
      specialties: skillsList,
    });
    toast.success('Skills, specialty & offerings updated.');
    forceUpdate(n => n + 1);
  }

  function handleLogout() {
    logout();
    toast('Logged out.', '');
    navigate('/login');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div className="body screen-enter" style={{ paddingBottom: 92, display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Identity Summary */}
        <Card padding={4} elevation="low">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Avatar name={prov?.name || user?.name || 'Provider'} size="lg" />
            <div style={{ minWidth: 0 }}>
              <Heading level={3} style={{ margin: 0, fontSize: 17 }}>{prov?.name || user?.name}</Heading>
              <Text type="supporting" size="xs" display="block">{user?.email}</Text>
              {prov?.rating ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 4, fontSize: 13, color: '#D97706', fontWeight: 600 }}>
                  <Star size={14} fill="#D97706" color="#D97706" />
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>{prov.rating}</span>
                  <span style={{ color: 'var(--gray)', fontWeight: 400 }}>({prov.totalJobs} completed jobs)</span>
                </div>
              ) : null}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
            {[
              { label: 'ID Verified', ok: prov?.idVerified, Icon: ShieldCheck },
              { label: 'Biz Verified', ok: prov?.bizVerified, Icon: FileText },
              { label: 'FixMate Verified', ok: prov?.verified, Icon: BadgeCheck },
            ].map(v => {
              const Icon = v.ok ? v.Icon : Clock;
              return (
                <Badge
                  key={v.label}
                  variant={v.ok ? 'success' : 'neutral'}
                  icon={<Icon size={12} />}
                  label={v.ok ? v.label : `${v.label} (Pending)`}
                />
              );
            })}
          </div>
        </Card>

        {activeFlags.length > 0 && (
          <Banner
            status="error"
            title={`${activeFlags.length} Active Customer Scam Alert(s)`}
            description={`Latest report (${activeFlags[0].date}): ${activeFlags[0].details}`}
          />
        )}

        {/* Availability */}
        {prov && (
          <Card padding={3} elevation="low">
            <Switch
              label="Available for jobs"
              description={avail ? 'Visible to nearby customers' : 'You are currently offline'}
              value={avail}
              onChange={toggleAvail}
              labelSpacing="spread"
              width="100%"
            />
          </Card>
        )}

        {/* Skills, Specialty & Offerings Editor */}
        {prov && (
          <Card padding={3.5} elevation="low">
            <form onSubmit={handleSaveCapabilities} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Wrench size={17} color="var(--blue)" />
                  <Heading level={4} style={{ margin: 0, fontSize: 15 }}>Skills, Specialty &amp; What You Provide</Heading>
                </div>
                <Badge variant="info" label={`${skillsList.length} skill${skillsList.length === 1 ? '' : 's'}`} />
              </div>

              <div>
                <Text size="xs" weight="semibold" display="block" style={{ marginBottom: 4 }}>Primary Specialty</Text>
                <input
                  type="text"
                  aria-label="Provider specialty"
                  placeholder="e.g. Inverter AC PCB & Double-Door Refrigerator Specialist"
                  value={specialtyInput}
                  onChange={e => setSpecialtyInput(e.target.value)}
                  style={{ width: '100%', padding: '9px 11px', borderRadius: 8, border: '1.5px solid var(--border)', fontSize: 16, fontFamily: 'inherit', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <Text size="xs" weight="semibold" display="block" style={{ marginBottom: 4 }}>What You Provide (Services &amp; Guarantees)</Text>
                <textarea
                  rows={2}
                  aria-label="What services and products you provide"
                  placeholder="e.g. Genuine OEM spare parts with barcode guarantee, doorstep diagnostics, 30-day workmanship warranty"
                  value={servicesInput}
                  onChange={e => setServicesInput(e.target.value)}
                  style={{ width: '100%', padding: '9px 11px', borderRadius: 8, border: '1.5px solid var(--border)', fontSize: 16, fontFamily: 'inherit', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <Text size="xs" weight="semibold" display="block" style={{ marginBottom: 6 }}>Select &amp; Add Skills</Text>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                  {Array.from(new Set([...PROVIDER_SKILL_SUGGESTIONS, ...skillsList])).map(skill => {
                    const activeSkill = skillsList.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => toggleSkill(skill)}
                        style={{
                          border: activeSkill ? '1.5px solid var(--blue)' : '1px solid var(--border)',
                          background: activeSkill ? 'var(--blue-50)' : '#fff',
                          color: activeSkill ? 'var(--blue-dark, var(--blue))' : 'var(--gray)',
                          borderRadius: 99,
                          padding: '5px 10px',
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {activeSkill ? '✓ ' : '+ '}{skill}
                      </button>
                    );
                  })}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="Add custom skill (e.g. Chimneys & Hob repair)"
                    aria-label="Custom skill name"
                    value={customSkill}
                    onChange={e => setCustomSkill(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddCustomSkill(); } }}
                    style={{ flex: 1, minWidth: 0, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 16, fontFamily: 'inherit', boxSizing: 'border-box' }}
                  />
                  <Button type="button" variant="secondary" size="sm" icon={<Plus size={14} />} label="Add" onClick={handleAddCustomSkill} />
                </div>
              </div>

              <Button type="submit" variant="primary" size="sm" width="100%" icon={<CheckCircle2 size={15} />} label="Save Skills &amp; Specialty" />
            </form>
          </Card>
        )}

        {/* Service Radius & KYC Docs */}
        {prov && (
          <Card padding={3.5} elevation="low">
            <Heading level={4} style={{ margin: '0 0 10px', fontSize: 15 }}>Service Radius &amp; KYC Documents</Heading>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                <Radar size={15} style={{ color: 'var(--blue)' }} /> Service Radius
              </span>
              <strong style={{ fontSize: 13, color: 'var(--blue)', fontVariantNumeric: 'tabular-nums' }}>{radius} km</strong>
            </div>
            <input
              type="range"
              min="2"
              max="15"
              value={radius}
              onChange={e => handleSaveRadius(e.target.value)}
              style={{ width: '100%', accentColor: 'var(--blue)', marginBottom: 12 }}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center', padding: 10, border: '1.5px dashed var(--border)', borderRadius: 8, cursor: 'pointer', fontSize: 12, textAlign: 'center', background: '#fff' }}>
                <ShieldCheck size={18} style={{ color: prov?.idVerified ? 'var(--green)' : 'var(--blue)' }} />
                <strong>ID Document</strong>
                <span style={{ fontSize: 11, color: prov?.idVerified ? 'var(--green)' : 'var(--gray)' }}>{prov?.idVerified ? 'Verified' : 'Tap to Upload'}</span>
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleDocUpload(e, 'id')} />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center', padding: 10, border: '1.5px dashed var(--border)', borderRadius: 8, cursor: 'pointer', fontSize: 12, textAlign: 'center', background: '#fff' }}>
                <FileText size={18} style={{ color: prov?.bizVerified ? 'var(--green)' : 'var(--blue)' }} />
                <strong>Trade License</strong>
                <span style={{ fontSize: 11, color: prov?.bizVerified ? 'var(--green)' : 'var(--gray)' }}>{prov?.bizVerified ? 'Verified' : 'Tap to Upload'}</span>
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleDocUpload(e, 'biz')} />
              </label>
            </div>
          </Card>
        )}

        {/* Recent Updates Log */}
        <Card padding={3.5} elevation="low">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Bell size={16} color="var(--blue)" />
            <Heading level={4} style={{ margin: 0, fontSize: 15 }}>Recent Notifications ({notifs.length})</Heading>
          </div>
          {notifs.length === 0 ? (
            <Text type="supporting" size="xs" display="block">Updates on assigned jobs, customer approvals, and alerts appear both here and in the header bell.</Text>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {notifs.slice(0, 5).map(n => (
                <div key={n.id} style={{ padding: 8, borderRadius: 8, background: 'var(--bg)', fontSize: 12 }}>
                  <strong style={{ display: 'block' }}>{n.title}</strong>
                  <span style={{ color: 'var(--gray)' }}>{n.text}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Quick Demo Switcher */}
        <Card padding={3.5} elevation="low">
          <Heading level={4} style={{ margin: '0 0 8px', fontSize: 14 }}>Switch Demo Provider</Heading>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {getProviders().slice(0, 6).map(p => {
              const linkedUser = getUserById(p.userId);
              const isCur = prov?.id === p.id;
              const liveJobs = getJobs({ providerId: p.id }).filter(j =>
                ['matched', 'accepted', 'diagnosing', 'quote_sent', 'in_progress'].includes(j.status)).length;
              return (
                <Button
                  key={p.id}
                  size="sm"
                  variant={isCur ? 'primary' : 'secondary'}
                  isDisabled={isCur || !linkedUser}
                  label={`${p.name.split(' ')[0]}${liveJobs ? ` (${liveJobs})` : ''}`}
                  onClick={() => {
                    const u = login(linkedUser.email, 'demo');
                    if (u) {
                      const next = getProviderByUser(u.id);
                      setAvail(next?.available ?? false);
                      setRadius(next?.serviceRadius || 5);
                      setSpecialtyInput(next?.specialty || '');
                      setServicesInput(next?.servicesProvided || '');
                      setSkillsList(next?.specialties || []);
                      toast.success(`Switched to ${p.name}`);
                      forceUpdate(n => n + 1);
                    }
                  }}
                />
              );
            })}
          </div>
        </Card>

        <Button
          variant="destructive"
          width="100%"
          icon={<LogOut size={16} />}
          label="Log out"
          onClick={handleLogout}
        />
      </div>

      <BottomTabs />
    </div>
  );
}
