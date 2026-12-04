import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card } from '@astryxdesign/core/Card';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Radar, Clock, BellRing } from 'lucide-react';
import TopBar from '../../components/TopBar';
import HairlineDispatchFigure from '../../components/HairlineFigure';
import { useToast } from '../../context/ToastContext';

export default function NoProvider() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const jobId = searchParams.get('jobId');
  const toast = useToast();
  const [expanded, setExpanded] = useState(false);
  const [notified, setNotified] = useState(false);

  function handleExpandRadius() {
    setExpanded(true);
    toast.info('Search radius expanded by 5 km. Searching again…');
    setTimeout(() => {
      if (jobId) navigate(`/matching/${jobId}`);
      else navigate('/home');
    }, 1200);
  }

  function handleNotifyMe() {
    setNotified(true);
    toast.success("We'll alert you the moment a verified provider becomes available!");
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '100%' }}>
      <TopBar title="No Provider Available" back={true} backTo="/home" />

      <div
        className="body screen-enter"
        style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '28px 20px', flex: 1 }}
      >
        <Card padding={5} elevation="low" style={{ width: '100%', maxWidth: 420 }}>
          <HairlineDispatchFigure
            expanded={expanded}
            label="Interactive isometric FixMate repair toolbox searching nearby specialists"
          />

          <Heading level={3} justify="center" style={{ margin: '10px 0 8px', fontSize: 19 }}>
            No Providers Found Nearby
          </Heading>
          <Text type="supporting" display="block" justify="center" style={{ maxWidth: 320, margin: '0 auto 22px' }}>
            All verified specialists in your current radius are occupied or outside operating hours.
          </Text>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Button
              label={expanded ? 'Expanding Radius…' : 'Expand Radius (+5 km)'}
              variant="primary"
              width="100%"
              isLoading={expanded}
              icon={<Radar size={16} />}
              onClick={handleExpandRadius}
            />

            <Button
              label="Schedule for Later"
              variant="secondary"
              width="100%"
              icon={<Clock size={16} />}
              onClick={() => navigate('/home')}
            />

            {!notified ? (
              <Button
                label="Notify Me When Available"
                variant="ghost"
                width="100%"
                icon={<BellRing size={16} />}
                onClick={handleNotifyMe}
              />
            ) : (
              <Banner
                status="success"
                title="Alert enabled"
                description="We'll notify you as soon as a specialist comes online."
              />
            )}
          </div>
        </Card>

        <div style={{ marginTop: 'auto', paddingTop: 20, width: '100%', maxWidth: 420 }}>
          <Button label="Back to Home" variant="ghost" width="100%" onClick={() => navigate('/home')} />
        </div>
      </div>
    </div>
  );
}
