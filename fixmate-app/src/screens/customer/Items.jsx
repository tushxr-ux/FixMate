import { useParams, useNavigate } from 'react-router-dom';
import { ChevronRight, Search } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Text } from '@astryxdesign/core/Text';
import { CATEGORIES } from '../../store';
import TopBar from '../../components/TopBar';
import ServiceIcon from '../../components/ServiceIcon';

export default function Items() {
  const { categoryId } = useParams();
  const navigate       = useNavigate();
  const cat = CATEGORIES.find(c => c.id === categoryId);

  if (!cat) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <TopBar title="Category not found" back backTo="/home" />
        <div className="body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Banner
            status="warning"
            title="Category not found"
            description="Unknown service category. Choose one from the home screen."
          />
          <Button
            variant="primary"
            label="Back to home"
            width="100%"
            onClick={() => navigate('/home')}
          />
        </div>
      </div>
    );
  }

  // Roadside emergency item gets special handling
  const handleItem = (item) => {
    if (item.n === 'EMERGENCY') {
      navigate('/emergency');
      return;
    }
    navigate(`/request/${cat.id}/${encodeURIComponent(item.n)}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <TopBar title={cat.name} back backTo="/home" />

      <div className="body screen-enter">
        <p className="sub">Select what needs help, or describe it below.</p>

        <div className="item-grid">
          {cat.items.map(item => {
            const isEmergency = item.n === 'EMERGENCY';
            return (
              <ClickableCard
                key={item.n}
                padding={2}
                elevation="low"
                variant={isEmergency ? 'red' : 'default'}
                aria-label={`${item.n} — book a repair`}
                onClick={() => handleItem(item)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  gap: 8,
                  minHeight: 112,
                }}
              >
                <span className="item-icon" style={{ background: isEmergency ? 'rgba(220,38,38,0.1)' : 'var(--blue-50)' }}>
                  <ServiceIcon
                    name={item.i}
                    size={26}
                    color={isEmergency ? 'var(--red)' : 'var(--blue)'}
                  />
                </span>
                <Text
                  size="sm"
                  weight="semibold"
                  justify="center"
                  style={{ color: isEmergency ? 'var(--red)' : 'var(--text)' }}
                >
                  {item.n}
                </Text>
              </ClickableCard>
            );
          })}
        </div>

        <ClickableCard
          padding={2}
          elevation="low"
          aria-label="Describe an issue not listed here"
          onClick={() => navigate(`/request/${cat.id}/${encodeURIComponent('Other Issue')}`)}
          style={{ width: '100%' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <Search size={18} style={{ color: 'var(--blue)', flexShrink: 0 }} />
              <div style={{ minWidth: 0 }}>
                <Text weight="semibold" size="sm">Not listed? Describe your issue</Text>
                <Text type="supporting" size="xs">Write a custom description for a tailored quote</Text>
              </div>
            </div>
            <ChevronRight size={18} style={{ color: 'var(--muted)', flexShrink: 0 }} />
          </div>
        </ClickableCard>
      </div>
    </div>
  );
}
