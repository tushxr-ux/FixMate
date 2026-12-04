import { useNavigate } from 'react-router-dom';
import { ChevronRight, Wrench } from 'lucide-react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Card } from '@astryxdesign/core/Card';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { useAuth } from '../../context/AuthContext';
import { getJobs, getProvider } from '../../store';
import TopBar from '../../components/TopBar';
import BottomTabs from '../../components/BottomTabs';
import EmptyState from '../../components/EmptyState';

export default function History() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const jobs     = user ? getJobs({ customerId: user.id }) : [];

  const statusConfig = {
    completed:             { variant: 'success', label: 'Completed' },
    quote_rejected:        { variant: 'neutral', label: 'Visiting fee only' },
    cancelled_by_customer: { variant: 'neutral', label: 'Cancelled' },
    in_progress:           { variant: 'info',    label: 'In progress' },
    matched:               { variant: 'info',    label: 'Provider assigned' },
    pending:               { variant: 'warning', label: 'Pending' },
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <TopBar title="Service history" back={false} />

      <div className="body screen-enter">
        {jobs.length === 0 ? (
          <EmptyState
            icon={<Wrench size={24} strokeWidth={1.75} />}
            title="No service history yet"
            body="Book your first repair and it will appear here."
            action={{ label: 'Book a repair', onClick: () => navigate('/home') }}
          />
        ) : (
          <Card padding={1} elevation="low">
            <List hasDividers density="balanced">
              {jobs.map(j => {
                const prov = getProvider(j.providerId);
                const cfg  = statusConfig[j.status] || { variant: 'neutral', label: j.status };
                return (
                  <ListItem
                    key={j.id}
                    label={prov?.name || 'Provider'}
                    description={
                      <Text type="supporting" size="xs" hasTabularNumbers>
                        {j.item} · {j.date} · ₹{j.total.toLocaleString('en-IN')}
                      </Text>
                    }
                    startContent={<Avatar name={prov?.name || 'Provider'} size="md" />}
                    endContent={
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Badge variant={cfg.variant} label={cfg.label} />
                        <ChevronRight size={16} style={{ color: 'var(--muted)' }} />
                      </div>
                    }
                    onClick={() => navigate(`/job/${j.id}`)}
                  />
                );
              })}
            </List>
          </Card>
        )}
      </div>

      <BottomTabs />
    </div>
  );
}
