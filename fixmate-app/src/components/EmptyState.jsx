import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Inbox, CheckCircle2, Search, Wrench } from 'lucide-react';

const ICON_MAP = {
  '✅': CheckCircle2,
  '🔍': Search,
  '🛠️': Wrench,
  '📭': Inbox,
};

export default function EmptyState({ icon, title, body, action }) {
  const IconComp = typeof icon === 'string' ? (ICON_MAP[icon] || Inbox) : null;

  return (
    <Card padding={6} variant="muted" style={{ textAlign: 'center' }}>
      <div className="empty-state" style={{ padding: '16px 8px' }}>
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 14,
            background: 'var(--blue-50)',
            border: '1px solid var(--blue-tint)',
            color: 'var(--blue)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {IconComp ? <IconComp size={24} strokeWidth={1.75} /> : (icon || <Inbox size={24} strokeWidth={1.75} />)}
        </div>
        <Heading level={3} justify="center" style={{ fontSize: 17, margin: '4px 0 0' }}>
          {title}
        </Heading>
        <Text type="supporting" display="block" justify="center" style={{ maxWidth: 300 }}>
          {body}
        </Text>
        {action && (
          <Button
            label={action.label}
            variant="primary"
            onClick={action.onClick}
            style={{ marginTop: 8 }}
          />
        )}
      </div>
    </Card>
  );
}
