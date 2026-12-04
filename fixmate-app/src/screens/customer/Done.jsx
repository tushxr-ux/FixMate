import { useParams, useNavigate } from 'react-router-dom';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { CheckCircle2, Info, History, Home } from 'lucide-react';
import { getJob } from '../../store';

export default function Done() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const job = getJob(jobId);
  const cancelled = job?.status === 'quote_rejected' || job?.status?.includes('cancel');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <div className="body body-center screen-enter">
        <Card padding={6} elevation="low" style={{ maxWidth: 380, width: '100%', textAlign: 'center' }}>
          <div className={`big-icon${cancelled ? ' warn' : ''}`}>
            {cancelled ? <Info size={34} /> : <CheckCircle2 size={34} />}
          </div>
          <Heading level={2} justify="center" style={{ fontSize: 22, margin: '0 0 8px' }}>
            {cancelled ? 'Job closed' : 'All done'}
          </Heading>
          <Text type="supporting" display="block" justify="center">
            {cancelled
              ? 'Visiting fee settled. Saved to your service history.'
              : 'Repair complete and payment confirmed. Saved to your service history.'}
          </Text>
          <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Button
              label="View service history"
              variant="primary"
              icon={<History size={16} />}
              onClick={() => navigate('/history')}
              width="100%"
            />
            <Button
              label="Back to home"
              variant="secondary"
              icon={<Home size={16} />}
              onClick={() => navigate('/home')}
              width="100%"
            />
          </div>
        </Card>
      </div>
    </div>
  );
}
