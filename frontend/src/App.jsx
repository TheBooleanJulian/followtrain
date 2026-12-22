import React, { useState, useEffect } from 'react';
import { fetch, LIVE } from './api';
import { Share2, Copy, Users, ExternalLink, Instagram, Facebook, Twitter, Linkedin, MessageCircle, Phone, AlertCircle } from 'lucide-react';

// API configuration. With no backend configured, ./api serves the same
// routes from localStorage so the archived app still works as a static page.
const API_BASE = import.meta.env.VITE_API_URL || '/api';

const FollowTrain = () => {
  const [trains, setTrains] = useState({});
  const [currentView, setCurrentView] = useState('create');
  const [currentTrainId, setCurrentTrainId] = useState(null);
  const [shareUrl, setShareUrl] = useState('');
  const [showCopied, setShowCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Platform configurations
  const platforms = {
    instagram: {
      name: 'Instagram',
      icon: Instagram,
      color: 'bg-gradient-to-r from-purple-500 to-pink-500',
      placeholder: 'instagram.com/username or @username',
      urlPattern: /(?:https?:\/\/)?(?:www\.)?instagram\.com\/([A-Za-z0-9_.]+)/,
      deepLink: (username) => `https://instagram.com/${username}`
    },
    tiktok: {
      name: 'TikTok',
      icon: MessageCircle,
      color: 'bg-gradient-to-r from-black to-gray-800',
      placeholder: 'tiktok.com/@username or @username',
      urlPattern: /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@([A-Za-z0-9_.]+)/,
      deepLink: (username) => `https://tiktok.com/@${username}`
    },
    twitter: {
      name: 'Twitter',
      icon: Twitter,
      color: 'bg-gradient-to-r from-blue-400 to-blue-600',
      placeholder: 'twitter.com/username or @username',
      urlPattern: /(?:https?:\/\/)?(?:www\.)?twitter\.com\/([A-Za-z0-9_]+)/,
      deepLink: (username) => `https://twitter.com/${username}`
    },
    linkedin: {
      name: 'LinkedIn',
      icon: Linkedin,
      color: 'bg-gradient-to-r from-blue-700 to-blue-900',
      placeholder: 'linkedin.com/in/username',
      urlPattern: /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([A-Za-z0-9_-]+)/,
      deepLink: (username) => `https://linkedin.com/in/${username}`
    },
    facebook: {
      name: 'Facebook',
      icon: Facebook,
      color: 'bg-gradient-to-r from-blue-600 to-blue-800',
      placeholder: 'facebook.com/username',
      urlPattern: /(?:https?:\/\/)?(?:www\.)?facebook\.com\/([A-Za-z0-9.]+)/,
      deepLink: (username) => `https://facebook.com/${username}`
    },
    telegram: {
      name: 'Telegram',
      icon: Phone,
      color: 'bg-gradient-to-r from-sky-400 to-sky-600',
      placeholder: 't.me/username or @username',
      urlPattern: /(?:https?:\/\/)?(?:www\.)?t\.me\/([A-Za-z0-9_]+)/,
      deepLink: (username) => `https://t.me/${username}`
    }
  };

  // Fetch train data
  const fetchTrain = async (id) => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${API_BASE}/trains/${id}`);
      
      if (!response.ok) {
        throw new Error('Train not found or expired');
      }
      
      const train = await response.json();
      setTrains(prev => ({ ...prev, [id]: train }));
      setCurrentTrainId(id);
      setCurrentView('join');
    } catch (err) {
      setError(err.message);
      setCurrentView('create');
    } finally {
      setLoading(false);
    }
  };

  // Handle URL parameters on component mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const trainId = urlParams.get('train');
    
    if (trainId) {
      fetchTrain(trainId);
    }
  }, []);

  // Create a new train
  const createTrain = async (trainData) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`${API_BASE}/trains`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(trainData),
      });
      
      if (!response.ok) {
        throw new Error('Failed to create train');
      }
      
      const train = await response.json();
      setTrains(prev => ({ ...prev, [train.id]: train }));
      setCurrentTrainId(train.id);
      setCurrentView('share');
      setShareUrl(`${window.location.origin}${window.location.pathname}?train=${train.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Join an existing train
  const joinTrain = async (trainId, username) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`${API_BASE}/trains/${trainId}/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to join train');
      }
      
      const updatedTrain = await response.json();
      setTrains(prev => ({ ...prev, [trainId]: updatedTrain }));
      setCurrentTrainId(trainId);
      setCurrentView('joined');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Copy share URL to clipboard
  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShowCopied(true);
      setTimeout(() => setShowCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  // Extract username from URL or input
  const extractUsername = (input, platform) => {
    const config = platforms[platform];
    if (!config) return null;
    
    // If it's already a username (no slashes or protocol)
    if (!input.includes('/') && !input.includes('@')) {
      return input;
    }
    
    // Extract from URL
    const match = input.match(config.urlPattern);
    if (match && match[1]) {
      return match[1];
    }
    
    // Extract from @username format
    const atMatch = input.match(/@([A-Za-z0-9_.]+)/);
    if (atMatch && atMatch[1]) {
      return atMatch[1];
    }
    
    return null;
  };

  // Create Train Form Component
  const CreateTrainForm = () => {
    const [formData, setFormData] = useState({
      name: '',
      platform: 'instagram',
      hostUsername: ''
    });

    const handleSubmit = (e) => {
      e.preventDefault();
      const username = extractUsername(formData.hostUsername, formData.platform);
      if (!username) {
        setError('Invalid username or URL format');
        return;
      }
      
      createTrain({
        ...formData,
        hostUsername: username
      });
    };

    return (
      <div className="max-w-md mx-auto bg-white rounded-xl shadow-md overflow-hidden md:max-w-2xl p-8">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-gray-800">Create a New FollowTrain</h2>
          <p className="mt-2 text-gray-600">Start a coordinated following session with your group</p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
              Train Name
            </label>
            <input
              type="text"
              id="name"
              required
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="e.g. Marketing Team Follows"
            />
          </div>
          
          <div>
            <label htmlFor="platform" className="block text-sm font-medium text-gray-700 mb-1">
              Social Media Platform
            </label>
            <select
              id="platform"
              required
              value={formData.platform}
              onChange={(e) => setFormData({...formData, platform: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            >
              {Object.entries(platforms).map(([key, platform]) => (
                <option key={key} value={key}>{platform.name}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label htmlFor="hostUsername" className="block text-sm font-medium text-gray-700 mb-1">
              Your {platforms[formData.platform].name} Username or Profile URL
            </label>
            <input
              type="text"
              id="hostUsername"
              required
              value={formData.hostUsername}
              onChange={(e) => setFormData({...formData, hostUsername: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              placeholder={platforms[formData.platform].placeholder}
            />
            <p className="mt-1 text-xs text-gray-500">
              You'll be the host of this train
            </p>
          </div>
          
          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
          >
            {loading ? 'Creating...' : 'Create Train'}
          </button>
        </form>
        
        {error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md flex items-center">
            <AlertCircle className="h-5 w-5 text-red-400 mr-2" />
            <span className="text-sm text-red-700">{error}</span>
          </div>
        )}
      </div>
    );
  };

  // Share Train Component
  const ShareTrain = () => {
    const train = trains[currentTrainId];
    if (!train) return null;
    
    const platform = platforms[train.platform];
    const Icon = platform.icon;
    
    return (
      <div className="max-w-md mx-auto bg-white rounded-xl shadow-md overflow-hidden md:max-w-2xl p-8">
        <div className="text-center mb-6">
          <div className={`inline-flex p-3 rounded-full ${platform.color} text-white mb-4`}>
            <Icon className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800">Train Created!</h2>
          <p className="mt-2 text-gray-600">Share this link with your group to start following together</p>
        </div>
        
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-900 truncate">{train.name}</p>
              <p className="text-sm text-gray-500">{platform.name} • {train.id}</p>
            </div>
            <div className="inline-flex items-center text-sm font-medium text-indigo-600">
              <Users className="mr-1 h-4 w-4" />
              <span>{train.participants.length}</span>
            </div>
          </div>
        </div>
        
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Share Link
          </label>
          <div className="flex">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 min-w-0 block w-full px-3 py-2 rounded-l-md border border-gray-300 bg-gray-50 text-gray-900 text-sm"
            />
            <button
              onClick={copyToClipboard}
              className="inline-flex items-center px-3 py-2 border border-l-0 border-gray-300 rounded-r-md bg-gray-50 text-sm font-medium text-gray-500 hover:bg-gray-100"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>
          {showCopied && (
            <p className="mt-1 text-sm text-green-600">Copied to clipboard!</p>
          )}
        </div>
        
        <div className="flex space-x-3">
          <button
            onClick={() => setCurrentView('manage')}
            className="flex-1 py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            View Train
          </button>
          <button
            onClick={() => setCurrentView('create')}
            className="flex-1 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Create Another
          </button>
        </div>
      </div>
    );
  };

  // Join Train Form Component
  const JoinTrainForm = () => {
    const [username, setUsername] = useState('');
    const train = trains[currentTrainId];
    if (!train) return null;
    
    const platform = platforms[train.platform];
    const Icon = platform.icon;
    
    const handleSubmit = (e) => {
      e.preventDefault();
      const extractedUsername = extractUsername(username, train.platform);
      if (!extractedUsername) {
        setError('Invalid username or URL format');
        return;
      }
      
      joinTrain(currentTrainId, extractedUsername);
    };
    
    return (
      <div className="max-w-md mx-auto bg-white rounded-xl shadow-md overflow-hidden md:max-w-2xl p-8">
        <div className="text-center mb-6">
          <div className={`inline-flex p-3 rounded-full ${platform.color} text-white mb-4`}>
            <Icon className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800">Join This Train</h2>
          <p className="mt-2 text-gray-600">Enter your {platform.name} username to join</p>
        </div>
        
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-900 truncate">{train.name}</p>
              <p className="text-sm text-gray-500">{platform.name} • {train.id}</p>
            </div>
            <div className="inline-flex items-center text-sm font-medium text-indigo-600">
              <Users className="mr-1 h-4 w-4" />
              <span>{train.participants.length}</span>
            </div>
          </div>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1">
              Your {platform.name} Username or Profile URL
            </label>
            <input
              type="text"
              id="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              placeholder={platform.placeholder}
            />
          </div>
          
          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
          >
            {loading ? 'Joining...' : 'Join Train'}
          </button>
        </form>
        
        {error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md flex items-center">
            <AlertCircle className="h-5 w-5 text-red-400 mr-2" />
            <span className="text-sm text-red-700">{error}</span>
          </div>
        )}
      </div>
    );
  };

  // Joined Confirmation Component
  const JoinedConfirmation = () => {
    const train = trains[currentTrainId];
    if (!train) return null;
    
    const platform = platforms[train.platform];
    const Icon = platform.icon;
    
    return (
      <div className="max-w-md mx-auto bg-white rounded-xl shadow-md overflow-hidden md:max-w-2xl p-8">
        <div className="text-center mb-6">
          <div className={`inline-flex p-3 rounded-full ${platform.color} text-white mb-4`}>
            <Icon className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800">You've Joined!</h2>
          <p className="mt-2 text-gray-600">You're now part of the {train.name} train</p>
        </div>
        
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-900 truncate">{train.name}</p>
              <p className="text-sm text-gray-500">{platform.name} • {train.id}</p>
            </div>
            <div className="inline-flex items-center text-sm font-medium text-indigo-600">
              <Users className="mr-1 h-4 w-4" />
              <span>{train.participants.length}</span>
            </div>
          </div>
        </div>
        
        <div className="space-y-3">
          <button
            onClick={() => setCurrentView('manage')}
            className="w-full py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            View Train Details
          </button>
          <button
            onClick={() => setCurrentView('create')}
            className="w-full py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Create Your Own Train
          </button>
        </div>
      </div>
    );
  };

  // Manage Train Component
  const ManageTrain = () => {
    const train = trains[currentTrainId];
    if (!train) return null;
    
    const platform = platforms[train.platform];
    const Icon = platform.icon;
    
    // Find current user in participants
    const currentUser = train.participants.find(p => 
      p.username === train.participants[0].username
    );
    
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-md overflow-hidden p-8">
        <div className="text-center mb-8">
          <div className={`inline-flex p-3 rounded-full ${platform.color} text-white mb-4 mx-auto`}>
            <Icon className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800">{train.name}</h2>
          <p className="mt-2 text-gray-600">{platform.name} • {train.id}</p>
          
          <div className="mt-4 flex justify-center space-x-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">{train.participants.length}</p>
              <p className="text-sm text-gray-500">Participants</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">{currentUser ? 'Host' : 'Member'}</p>
              <p className="text-sm text-gray-500">Your Role</p>
            </div>
          </div>
        </div>
        
        <div className="mb-8">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Participants</h3>
          <div className="bg-gray-50 rounded-lg divide-y divide-gray-200">
            {train.participants.map((participant, index) => (
              <div key={index} className="px-4 py-3 flex items-center justify-between">
                <div className="flex items-center">
                  <div className="flex-shrink-0 h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center">
                    <span className="text-indigo-800 font-medium">
                      {participant.username.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-900">{participant.username}</p>
                    <p className="text-sm text-gray-500">
                      Joined {new Date(participant.joinedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                {index === 0 && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                    Host
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => {
              window.open(platform.deepLink(train.participants[0].username), '_blank');
            }}
            className="flex-1 inline-flex justify-center items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            <ExternalLink className="mr-2 h-4 w-4" />
            Visit Profile
          </button>
          <button
            onClick={() => {
              setShareUrl(`${window.location.origin}${window.location.pathname}?train=${train.id}`);
              setCurrentView('share');
            }}
            className="flex-1 inline-flex justify-center items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            <Share2 className="mr-2 h-4 w-4" />
            Share Train
          </button>
        </div>
        
        <div className="mt-6 text-center">
          <button
            onClick={() => setCurrentView('create')}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
          >
            Create a new train
          </button>
        </div>
      </div>
    );
  };

  // Render current view
  const renderCurrentView = () => {
    switch (currentView) {
      case 'create':
        return <CreateTrainForm />;
      case 'share':
        return <ShareTrain />;
      case 'join':
        return <JoinTrainForm />;
      case 'joined':
        return <JoinedConfirmation />;
      case 'manage':
        return <ManageTrain />;
      default:
        return <CreateTrainForm />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <div className="inline-flex p-3 bg-indigo-600 rounded-full text-white">
              <Share2 className="h-8 w-8" />
            </div>
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
            FollowTrain
          </h1>
          <p className="mt-3 text-xl text-gray-500">
            Coordinate group social media following
          </p>
        </div>
        
        {renderCurrentView()}
        
        <div className="mt-12 text-center text-sm text-gray-500">
          <p>FollowTrain • Making social media coordination simple</p>
          {!LIVE && (
            <p className="mt-2 text-xs text-gray-400">
              Archived demo: trains are stored in this browser only.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default FollowTrain;
