import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Ambulance,
  BatteryWarning,
  Bike,
  Car,
  CheckCircle2,
  Disc,
  Fuel,
  LocateFixed,
  Phone,
  ShieldAlert,
  Siren,
  Truck,
  Wrench,
  Zap,
} from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { createJob } from '../../store';
import TopBar from '../../components/TopBar';
import { useToast } from '../../context/ToastContext';
import HospitalLocator from '../../components/HospitalLocator';

export default function Emergency() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const toast     = useToast();

  const [vehicle, setVehicle] = useState('car');
  const [selectedIssue, setSelectedIssue] = useState('');
  const [towDestination, setTowDestination] = useState('Nearest authorized workshop');
  const [showSafetyModal, setShowSafetyModal] = useState(false);
  const [geoLoc, setGeoLoc] = useState(null);

  const issues = [
    { id: 'Battery dead',    label: 'Battery Dead',     Icon: BatteryWarning, desc: 'Jumpstart or battery check' },
    { id: 'Tyre puncture',   label: 'Tyre Puncture',    Icon: Disc,           desc: 'Stepney change or puncture fix' },
    { id: 'Fuel out',        label: 'Ran Out of Fuel',  Icon: Fuel,           desc: 'Tow to petrol pump — no fuel delivery' },
    { id: 'Towing',          label: 'Towing Needed',    Icon: Truck,          desc: 'Flatbed or chain tow to garage' },
    { id: 'Engine fault',    label: 'Engine Breakdown', Icon: Wrench,         desc: 'Overheating, clutch, or starting issue' },
    { id: 'Collision / SOS', label: 'Collision / SOS',  Icon: Siren,          desc: 'Accident or active danger' },
  ];

  function handleSelectIssue(issueId) {
    if (issueId === 'Collision / SOS') {
      setShowSafetyModal(true);
      return;
    }
    setSelectedIssue(issueId);
    if (issueId === 'Fuel out') {
      setTowDestination('Nearest petrol pump');
    } else if (issueId === 'Towing' && towDestination === 'Nearest petrol pump') {
      setTowDestination('Nearest authorized workshop');
    }
  }

  function handleDispatch() {
    if (!selectedIssue) {
      toast.warn('Please select the breakdown service needed.');
      return;
    }

    let extraDetails = `Vehicle: ${vehicle === 'car' ? '4-Wheeler (Car/SUV)' : '2-Wheeler (Bike/Scooter)'}`;
    if (selectedIssue === 'Fuel out') {
      extraDetails += ` · Service: Tow to pump · Destination: ${towDestination || 'Nearest petrol pump'}`;
    } else if (selectedIssue === 'Towing') {
      extraDetails += ` · Destination: ${towDestination || 'Nearest authorized workshop'}`;
    }

    const job = createJob({
      category: 'roadside',
      item: `${vehicle === 'car' ? 'Car' : 'Bike'} — ${selectedIssue === 'Fuel out' ? 'Tow to Petrol Pump' : selectedIssue}`,
      issue: `ROAD SERVICE: ${selectedIssue === 'Fuel out' ? 'Ran Out of Fuel (Tow to nearest petrol pump per Section 5.9)' : selectedIssue}. ${extraDetails}`,
      mode: 'immediate',
      location: location.state?.location || { address: 'Western Express Highway, Near Thakur Complex Flyover, Kandivali East, Mumbai', lat: 19.2062, lng: 72.8710 },
    });

    if (job) {
      toast.success('Roadside rescue dispatched! Locating nearest mobile mechanic.');
      navigate(`/matching/${job.id}`);
    } else {
      navigate('/login');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '100%' }}>
      <TopBar title="Roadside Assistance" back backTo="/home" />

      <div className="body screen-enter" style={{ paddingBottom: 32, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Banner
          status="error"
          icon={<ShieldAlert size={18} />}
          title="Accident or physical injury?"
          description="Do not wait for a mechanic — call 112 immediately."
          endContent={
            <a
              href="tel:112"
              style={{
                padding: '6px 10px',
                borderRadius: 6,
                background: 'var(--red)',
                color: '#fff',
                fontSize: 12,
                fontWeight: 700,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Phone size={13} /> 112
            </a>
          }
        />

        {/* Vehicle Selection */}
        <div>
          <p className="section-title" style={{ marginBottom: 8 }}>Select Your Vehicle</p>
          <div style={{ display: 'flex', gap: 10 }}>
            {[
              { id: 'bike', label: '2-Wheeler (Bike/Scooter)', Icon: Bike },
              { id: 'car',  label: '4-Wheeler (Car/SUV)',      Icon: Car },
            ].map(v => {
              const Icon = v.Icon;
              const isSelected = vehicle === v.id;
              return (
                <ClickableCard
                  key={v.id}
                  padding={3}
                  variant={isSelected ? 'blue' : 'default'}
                  elevation="low"
                  onClick={() => setVehicle(v.id)}
                  style={{ flex: 1, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}
                >
                  <Icon size={26} style={{ color: isSelected ? 'var(--blue)' : 'var(--muted)' }} />
                  <Text size="xs" weight="bold" justify="center">{v.label}</Text>
                </ClickableCard>
              );
            })}
          </div>
        </div>

        {/* Breakdown Issue Grid */}
        <div>
          <p className="section-title" style={{ marginBottom: 8 }}>What is the Issue?</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {issues.map(o => {
              const Icon = o.Icon;
              const isSelected = selectedIssue === o.id;
              const isSos = o.id === 'Collision / SOS';
              return (
                <ClickableCard
                  key={o.id}
                  padding={2.5}
                  variant={isSelected ? 'blue' : isSos ? 'red' : 'default'}
                  elevation="low"
                  onClick={() => handleSelectIssue(o.id)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 10,
                        background: isSos ? 'rgba(220,38,38,0.12)' : 'var(--blue-50)',
                        color: isSos ? 'var(--red)' : 'var(--blue)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={20} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Text size="sm" weight="bold" display="block">{o.label}</Text>
                      <Text type="supporting" size="xs" display="block">{o.desc}</Text>
                    </div>
                    {isSelected && <CheckCircle2 size={20} style={{ color: 'var(--blue)', flexShrink: 0 }} />}
                  </div>
                </ClickableCard>
              );
            })}
          </div>
        </div>

        {/* Specific logic for Fuel out or Towing */}
        {(selectedIssue === 'Fuel out' || selectedIssue === 'Towing') && (
          <Card padding={3} variant="muted" elevation="none">
            <Heading level={4} style={{ margin: '0 0 8px', fontSize: 14 }}>
              {selectedIssue === 'Fuel out' ? 'Tow Destination (Nearest Petrol Pump)' : 'Towing Destination'}
            </Heading>
            {selectedIssue === 'Fuel out' && (
              <div style={{ marginBottom: 10 }}>
                <Banner
                  status="warning"
                  title="Towing only — no fuel delivery"
                  description="FixMate does not deliver fuel. We tow your vehicle to the nearest licensed petrol pump (HP / IndianOil / BPCL). ₹99 towing fee applies."
                />
              </div>
            )}
            <TextInput
              type="text"
              label="Destination address"
              isLabelHidden
              placeholder={selectedIssue === 'Fuel out' ? 'e.g. Nearest petrol pump (HP / IndianOil / BPCL)' : 'e.g. Nearest Authorized Service Center, or Garage Address'}
              value={towDestination}
              onChange={val => setTowDestination(val)}
              width="100%"
            />
          </Card>
        )}

        <div>
          <Button
            variant="primary"
            size="lg"
            width="100%"
            isDisabled={!selectedIssue}
            icon={<Zap size={18} />}
            label={`Dispatch Nearest Roadside Mechanic (${selectedIssue === 'Towing' || selectedIssue === 'Fuel out' ? '₹99 Towing Fee' : '₹50 Visiting Fee'})`}
            onClick={handleDispatch}
          />
          <Text type="supporting" size="xs" justify="center" display="block" style={{ marginTop: 10, lineHeight: 1.45 }}>
            {selectedIssue === 'Towing' || selectedIssue === 'Fuel out'
              ? 'Towing Fee: ₹99 applies when service is accepted, or ₹199 if declined after on-site inspection.'
              : 'Live GPS location shared with technician immediately upon dispatch.'}
          </Text>
        </div>
      </div>

      {/* Emergency Collision / SOS Modal */}
      {showSafetyModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            zIndex: 1000,
          }}
        >
          <Card
            padding={5}
            elevation="high"
            style={{
              maxWidth: 370,
              width: '100%',
              textAlign: 'center',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <div
              style={{
                width: 54,
                height: 54,
                borderRadius: '50%',
                background: '#FEE2E2',
                color: 'var(--red)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 12px',
              }}
            >
              <Siren size={28} />
            </div>
            <Heading level={3} style={{ margin: '0 0 8px', fontSize: 18, color: '#991B1B' }}>
              Active Danger or Accident?
            </Heading>
            <Text type="supporting" size="sm" display="block" style={{ marginBottom: 16, lineHeight: 1.5 }}>
              If anyone is injured or there is risk in live traffic, please reach emergency responders immediately. Repair dispatches cannot assist with medical or collision emergencies.
            </Text>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
              <a
                href="tel:112"
                className="btn btn-danger"
                style={{ textDecoration: 'none' }}
              >
                <Phone size={16} /> Call 112 (National Emergency)
              </a>
              <a
                href="tel:108"
                className="btn btn-outline"
                style={{ borderColor: 'var(--red)', color: 'var(--red)', textDecoration: 'none' }}
              >
                <Ambulance size={16} /> Call 108 (Ambulance)
              </a>
            </div>

            <Divider style={{ margin: '12px 0' }} />

            <div style={{ textAlign: 'left', marginBottom: 14 }}>
              <Text weight="bold" size="xs" display="block" style={{ marginBottom: 8 }}>Nearby hospitals</Text>
              {(() => {
                const loc = geoLoc || (location.state?.location?.lat != null ? location.state.location : null);
                if (loc) {
                  return <HospitalLocator lat={loc.lat} lng={loc.lng} />;
                }
                return (
                  <div>
                    <Text type="supporting" size="xs" display="block" style={{ marginBottom: 8 }}>
                      Enable location to see nearby hospitals
                    </Text>
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<LocateFixed size={14} />}
                      label="Use my location"
                      onClick={() => {
                        navigator.geolocation?.getCurrentPosition(
                          pos => setGeoLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
                          () => {}
                        );
                      }}
                    />
                  </div>
                );
              })()}
            </div>

            <Button
              variant="ghost"
              width="100%"
              label="Cancel / Back to Breakdown Service"
              onClick={() => setShowSafetyModal(false)}
            />
          </Card>
        </div>
      )}
    </div>
  );
}
