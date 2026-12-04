import { useNavigate } from 'react-router-dom';
import { Card } from '@astryxdesign/core/Card';
import { Avatar, AvatarStatusDot } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { ExternalLink, ShieldCheck, BadgeCheck, Briefcase, Clock, Star } from 'lucide-react';
import { distLabel } from '../store';

export default function ProviderCard({ provider: p, compact = false }) {
  const navigate = useNavigate();
  if (!p) return null;
  const dist = p.distKm ? distLabel(p.distKm) : null;

  return (
    <Card padding={4} elevation="low" style={{ marginBottom: 16 }}>
      <div className="prov-top" style={{ marginBottom: compact ? 0 : 12 }}>
        <Avatar
          name={p.name}
          size="lg"
          status={<AvatarStatusDot variant={p.available ? 'success' : 'neutral'} />}
          onClick={() => navigate(`/provider-profile/${p.id}`)}
          tooltip="View provider profile"
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3
            style={{ cursor: 'pointer', margin: '0 0 4px', fontSize: 16, fontWeight: 700 }}
            onClick={() => navigate(`/provider-profile/${p.id}`)}
          >
            {p.name}
          </h3>
          {p.rating > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', color: 'var(--text-muted)', fontSize: 12.5 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 700, color: 'var(--text)', fontVariantNumeric: 'tabular-nums' }}>
                <Star size={13} fill="#F59E0B" color="#F59E0B" />
                {p.rating}
              </span>
              <Text type="supporting" size="sm" hasTabularNumbers>
                ({p.totalJobs} jobs){dist ? ` · ${dist}` : ''}
              </Text>
            </div>
          )}
        </div>
        <Button
          label="View provider profile"
          isIconOnly
          variant="ghost"
          size="sm"
          icon={<ExternalLink size={16} />}
          onClick={() => navigate(`/provider-profile/${p.id}`)}
          tooltip="View profile"
        />
      </div>

      {!compact && (
        <>
          <div className="verify-strip">
            <Badge
              variant={p.verified ? 'success' : 'neutral'}
              label={p.verified ? 'FixMate Verified' : 'Verification Pending'}
              icon={p.verified ? <BadgeCheck size={13} /> : <Clock size={13} />}
            />
            {p.idVerified && (
              <Badge variant="info" label="ID Verified" icon={<ShieldCheck size={13} />} />
            )}
            {p.bizVerified && (
              <Badge variant="info" label="Biz Verified" icon={<Briefcase size={13} />} />
            )}
          </div>
          <div className="tags" style={{ marginTop: 10 }}>
            {(p.specialties || []).map(s => (
              <span key={s} className="tag">{s}</span>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}
