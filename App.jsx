import React, { useState, useEffect, useRef } from 'react';
import { 
  ShieldAlert, 
  Map as MapIcon, 
  Users, 
  Wifi, 
  WifiOff, 
  MessageSquare, 
  Bell, 
  MapPin, 
  Activity, 
  CheckCircle2,
  Plus,
  Phone,
  Radio,
  AlertTriangle
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [isOnline, setIsOnline] = useState(true);
  
  // SOS Button State
  const [sosState, setSosState] = useState('idle'); // idle, active
  const [isPressing, setIsPressing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [actionLog, setActionLog] = useState([]);
  
  const timerRef = useRef(null);
  const DURATION_MS = 2000; // 2 seconds to trigger
  const INTERVAL_MS = 20;   // Update every 20ms

  // Mock Data for Trusted Contacts
  const [contacts] = useState([
    { id: 1, name: 'Mom', phone: '+1 234 567 8900', relation: 'Family' },
    { id: 2, name: 'Brother', phone: '+1 987 654 3210', relation: 'Family' },
    { id: 3, name: 'Sarah', phone: '+1 555 123 4567', relation: 'Friend' },
  ]);

  useEffect(() => {
    if (isPressing && sosState !== 'active') {
      timerRef.current = setInterval(() => {
        setProgress((prev) => {
          const nextProgress = prev + (100 / (DURATION_MS / INTERVAL_MS));
          if (nextProgress >= 100) {
            clearInterval(timerRef.current);
            triggerEmergency();
            triggerHapticFeedback();
            return 100;
          }
          return nextProgress;
        });
      }, INTERVAL_MS);
    } else {
      clearInterval(timerRef.current);
      if (sosState !== 'active') {
        setProgress(0);
      }
    }
    return () => clearInterval(timerRef.current);
  }, [isPressing, sosState]);

  const handlePressStart = (e) => {
    if(e.type === 'touchstart') e.preventDefault();
    setIsPressing(true);
  };

  const handlePressEnd = () => {
    setIsPressing(false);
  };

  const triggerHapticFeedback = () => {
    if (window.navigator && window.navigator.vibrate) {
      window.navigator.vibrate([200, 100, 200]);
    }
  };

  const cancelSOS = () => {
    setSosState('idle');
    setProgress(0);
    setIsPressing(false);
    setActionLog([]);
  };

  const triggerEmergency = () => {
    setSosState('active');
    const sequence = [];
    
    // 1. Live Location Sharing
    sequence.push({ icon: <MapPin className="w-5 h-5 text-blue-500" />, text: "Acquiring High-Accuracy GPS Coordinates..." });
    setActionLog([...sequence]);
    
    setTimeout(() => {
      // 2. Emergency SMS / Cloud Services
      if (isOnline) {
        sequence.push({ icon: <Activity className="w-5 h-5 text-green-500" />, text: "Cloud Services: Syncing real-time data..." });
        sequence.push({ icon: <CheckCircle2 className="w-5 h-5 text-green-500" />, text: "Alerts sent to Trusted Contacts via App/Cloud." });
      } else {
        sequence.push({ icon: <MessageSquare className="w-5 h-5 text-orange-500" />, text: "Offline Mode: Routing via SMS Gateway..." });
        sequence.push({ icon: <CheckCircle2 className="w-5 h-5 text-orange-500" />, text: "Emergency SMS delivered with GPS link." });
      }
      setActionLog([...sequence]);
    }, 1500);

    setTimeout(() => {
      // 3. Nearby User Notification
      sequence.push({ icon: <Radio className="w-5 h-5 text-purple-500" />, text: "Scanning for nearby app users..." });
      setActionLog([...sequence]);
    }, 3000);

    setTimeout(() => {
      sequence.push({ icon: <Bell className="w-5 h-5 text-red-500" />, text: "Notified 4 nearby users for immediate assistance." });
      setActionLog([...sequence]);
    }, 4500);
  };

  return (
    <div className="min-h-screen bg-gray-200 flex items-center justify-center p-4 sm:p-8 font-sans">
      <div className="w-full max-w-[400px] bg-white rounded-[40px] shadow-2xl overflow-hidden flex flex-col h-[800px] max-h-full relative border-[8px] border-gray-900">
        
        {/* Dynamic Status Bar / Header */}
        <div className={`px-6 pt-10 pb-4 flex justify-between items-center transition-colors duration-300 z-20 shadow-sm ${sosState === 'active' ? 'bg-red-600 text-white' : 'bg-white text-black'}`}>
          <div className="flex items-center space-x-2">
            <ShieldAlert className={`w-6 h-6 ${sosState === 'active' ? 'text-white' : 'text-red-600'}`} />
            <h1 className="text-xl font-bold tracking-tight">SafetyNet</h1>
          </div>
          
          {/* Network Toggle to demonstrate Offline/SMS capabilities */}
          <button 
            onClick={() => setIsOnline(!isOnline)}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
              sosState === 'active' 
                ? 'bg-red-700/50 text-white hover:bg-red-800' 
                : isOnline ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-orange-100 text-orange-700 hover:bg-orange-200'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? 'System Online' : 'Offline Mode'}</span>
          </button>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto bg-gray-50 relative">
          {activeTab === 'home' && (
            <HomeTab 
              sosState={sosState} 
              isPressing={isPressing}
              progress={progress}
              handlePressStart={handlePressStart}
              handlePressEnd={handlePressEnd}
              cancelSOS={cancelSOS}
              actionLog={actionLog}
            />
          )}
          {activeTab === 'map' && <MapTab sosState={sosState} />}
          {activeTab === 'contacts' && <ContactsTab contacts={contacts} />}
        </div>

        {/* Bottom Navigation */}
        <div className={`flex justify-around items-center py-4 px-6 bg-white border-t border-gray-100 shadow-[0_-4px_20px_rgba(0,0,0,0.02)] z-20 ${sosState === 'active' ? 'opacity-50 pointer-events-none' : ''}`}>
          <NavButton 
            icon={<ShieldAlert />} label="SOS" isActive={activeTab === 'home'} 
            onClick={() => setActiveTab('home')} activeColor="text-red-600"
          />
          <NavButton 
            icon={<MapIcon />} label="Location" isActive={activeTab === 'map'} 
            onClick={() => setActiveTab('map')} activeColor="text-blue-600"
          />
          <NavButton 
            icon={<Users />} label="Contacts" isActive={activeTab === 'contacts'} 
            onClick={() => setActiveTab('contacts')} activeColor="text-purple-600"
          />
        </div>
      </div>
    </div>
  );
}

function HomeTab({ sosState, isPressing, progress, handlePressStart, handlePressEnd, cancelSOS, actionLog }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-full p-6 animate-in fade-in duration-300">
      
      <div className="flex-1 flex flex-col items-center justify-center w-full">
        {sosState === 'idle' && (
          <div className="flex flex-col items-center">
            {/* Interactive SOS Button */}
            <div 
              className="relative w-64 h-64 flex items-center justify-center select-none"
              onMouseDown={handlePressStart}
              onMouseUp={handlePressEnd}
              onMouseLeave={handlePressEnd}
              onTouchStart={handlePressStart}
              onTouchEnd={handlePressEnd}
            >
              <div className={`absolute inset-0 bg-red-600 rounded-full blur-2xl transition-opacity duration-300 ${isPressing ? 'opacity-50' : 'opacity-20'}`}></div>
              
              {/* SVG Progress Ring */}
              <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="48" fill="none" stroke="#fee2e2" strokeWidth="4" />
                <circle 
                  cx="50" cy="50" r="48" 
                  fill="none" 
                  stroke="#dc2626" 
                  strokeWidth="4"
                  strokeDasharray="301.59"
                  strokeDashoffset={301.59 - (progress / 100) * 301.59}
                  className="transition-all duration-75 ease-linear"
                />
              </svg>

              <div className={`absolute inset-2 bg-gradient-to-b from-red-500 to-red-700 rounded-full flex items-center justify-center cursor-pointer shadow-[inset_0_-8px_16px_rgba(0,0,0,0.2)] transition-transform duration-200 ${isPressing ? 'scale-95' : 'scale-100 hover:scale-[1.02]'}`}>
                <span className="text-white text-6xl font-bold tracking-widest drop-shadow-md">SOS</span>
              </div>
            </div>
            
            <div className="mt-12 text-center h-16 flex flex-col justify-center">
               {isPressing ? (
                 <p className="text-red-500 font-bold text-lg animate-pulse">Hold to activate...</p>
               ) : (
                 <>
                   <p className="text-gray-800 font-bold text-lg mb-1">Emergency Alert</p>
                   <p className="text-gray-500 font-medium text-sm">Press and hold for 2 seconds</p>
                 </>
               )}
            </div>
          </div>
        )}

        {sosState === 'active' && (
          <div className="w-full flex flex-col items-center">
            <div className="w-32 h-32 bg-red-100 rounded-full flex items-center justify-center mb-6 animate-pulse">
              <AlertTriangle className="w-16 h-16 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-red-600 mb-1">SOS Triggered</h2>
            <p className="text-sm text-gray-600 mb-8 text-center">
              Help is on the way. Your live location is being shared.
            </p>

            {/* Live Action Logs */}
            <div className="w-full bg-white rounded-2xl p-5 shadow-sm border border-gray-100 space-y-4 mb-8">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">System Status</h3>
              {actionLog.map((log, index) => (
                <div key={index} className="flex items-start space-x-3 text-sm animate-in slide-in-from-left-4 fade-in duration-300">
                  <div className="mt-0.5">{log.icon}</div>
                  <span className="text-gray-700 leading-snug">{log.text}</span>
                </div>
              ))}
              {actionLog.length === 0 && (
                <div className="flex justify-center py-4">
                  <div className="w-6 h-6 border-2 border-gray-200 border-t-red-500 rounded-full animate-spin"></div>
                </div>
              )}
            </div>

            <button 
              onClick={cancelSOS}
              className="w-full py-4 bg-gray-900 text-white rounded-xl font-bold hover:bg-gray-800 shadow-lg active:scale-95 transition-transform"
            >
              Mark as Safe / Cancel Alert
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function MapTab({ sosState }) {
  return (
    <div className="w-full h-full flex flex-col bg-gray-100 relative animate-in fade-in duration-300">
      <div className="absolute top-0 w-full p-4 z-10">
        <div className="bg-white/95 backdrop-blur-md rounded-xl p-4 shadow-sm flex items-center space-x-3 border border-gray-200">
          <div className="bg-blue-100 p-2 rounded-full">
            <MapPin className="w-5 h-5 text-blue-600" />
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-bold text-gray-900">Live Location</h3>
            <p className="text-xs text-gray-500">High-accuracy GPS enabled</p>
          </div>
        </div>
      </div>

      <div className="flex-1 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-gray-200 relative overflow-hidden flex items-center justify-center">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'linear-gradient(#94a3b8 1px, transparent 1px), linear-gradient(90deg, #94a3b8 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>

        {/* Current User Marker */}
        <div className="relative z-10 flex flex-col items-center mt-12">
          {sosState === 'active' && (
            <>
              <div className="absolute w-64 h-64 bg-red-500/20 rounded-full animate-ping" style={{ animationDuration: '3s' }}></div>
              <div className="absolute w-96 h-96 bg-red-500/10 rounded-full animate-pulse" style={{ animationDuration: '2s' }}></div>
            </>
          )}
          
          <div className="w-6 h-6 bg-blue-600 border-4 border-white rounded-full shadow-lg z-20 relative">
             {sosState === 'active' && (
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white animate-bounce"></div>
             )}
          </div>
          <div className="mt-2 bg-gray-900 text-white text-[10px] px-3 py-1.5 rounded-full shadow-md font-bold z-20">
            You are here
          </div>
        </div>

        {/* Nearby Users Simulation */}
        {sosState === 'active' && (
          <>
            <NearbyUser style={{ top: '25%', left: '20%' }} distance="150m" />
            <NearbyUser style={{ top: '65%', right: '15%' }} distance="300m" />
            <NearbyUser style={{ bottom: '20%', left: '35%' }} distance="450m" />
          </>
        )}
      </div>

      <div className="bg-white p-6 rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.06)] z-10">
        <h4 className="font-bold text-gray-900 mb-2">Nearby User Notification</h4>
        {sosState === 'active' ? (
           <p className="text-sm text-gray-600 flex items-center"><Radio className="w-4 h-4 mr-2 text-red-500 animate-pulse"/> Alerting nearby volunteers within a 500m radius.</p>
        ) : (
           <p className="text-sm text-gray-500">Optional feature alerts nearby app users who can provide immediate assistance during emergencies.</p>
        )}
      </div>
    </div>
  );
}

function NearbyUser({ style, distance }) {
  return (
    <div className="absolute flex flex-col items-center" style={style}>
      <div className="w-4 h-4 bg-purple-500 border-2 border-white rounded-full shadow-sm"></div>
      <div className="mt-1 bg-white text-purple-700 text-[9px] px-1.5 py-0.5 rounded shadow border border-purple-100 font-bold">
        {distance}
      </div>
    </div>
  )
}

function ContactsTab({ contacts }) {
  return (
    <div className="p-6 h-full flex flex-col animate-in fade-in duration-300">
      <div className="flex justify-between items-center mb-6 mt-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Trusted Contacts</h2>
          <p className="text-sm text-gray-500 mt-1">Receive simultaneous alerts</p>
        </div>
        <button className="w-12 h-12 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center hover:bg-purple-200 transition-colors shadow-sm">
          <Plus className="w-6 h-6" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 pb-20">
        {contacts.map(contact => (
          <div key={contact.id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-100 to-indigo-50 rounded-full flex items-center justify-center text-purple-600 font-bold text-lg border border-purple-100">
              {contact.name.charAt(0)}
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-gray-900">{contact.name}</h3>
              <p className="text-xs text-gray-500">{contact.relation} • {contact.phone}</p>
            </div>
            <button className="p-3 text-gray-400 hover:text-green-500 hover:bg-green-50 rounded-full transition-colors">
              <Phone className="w-5 h-5" />
            </button>
          </div>
        ))}
        
        <div className="mt-6 bg-purple-50 rounded-xl p-4 border border-purple-100 flex items-start space-x-3">
          <Users className="w-5 h-5 text-purple-600 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-purple-800 leading-relaxed">
            <strong>Trusted Contacts Network:</strong> When SOS is activated, all contacts listed here will receive a simultaneous alert with your live GPS tracking link, ensuring coordinated rescue efforts.
          </p>
        </div>
      </div>
    </div>
  );
}

function NavButton({ icon, label, isActive, onClick, activeColor }) {
  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center space-y-1.5 p-2 min-w-[72px] transition-colors ${isActive ? activeColor : 'text-gray-400 hover:text-gray-600'}`}
    >
      <div className={`transition-transform duration-200 ${isActive ? 'scale-110' : 'scale-100'}`}>
        {React.cloneElement(icon, { className: 'w-6 h-6' })}
      </div>
      <span className={`text-[11px] font-medium tracking-wide ${isActive ? 'font-bold' : ''}`}>{label}</span>
    </button>
  );
}