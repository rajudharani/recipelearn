"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import ProtectedRoute from "@/components/ProtectedRoute";
import { Clock, Camera, Trophy, CheckCircle, XCircle, Sparkles } from "lucide-react";

interface Challenge {
  _id: string;
  ingredients: string[];
  theme: string;
  timeLimit: number;
  status: string;
  startedAt: string;
  expiresAt: string;
  submission?: {
    dishName: string;
    description: string;
    photo: string;
    submittedAt: string;
  };
}

interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
}

const BADGE_INFO: Record<string, Badge> = {
  first_challenge: {
    id: "first_challenge",
    name: "First Challenge",
    description: "Completed your first Mystery Bag Challenge!",
    icon: "🎉"
  },
  on_time_chef: {
    id: "on_time_chef",
    name: "On-Time Chef",
    description: "Completed a challenge within the time limit!",
    icon: "⏰"
  },
  speed_demon: {
    id: "speed_demon",
    name: "Speed Demon",
    description: "Completed a challenge in half the time!",
    icon: "⚡"
  },
  theme_master: {
    id: "theme_master",
    name: "Theme Master",
    description: "Completed 5 challenges with the same theme!",
    icon: "👑"
  }
};

export default function ChallengePage() {
  const { data: session } = useSession();
  const [activeChallenge, setActiveChallenge] = useState<Challenge | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [badges, setBadges] = useState<string[]>([]);
  const [challengeHistory, setChallengeHistory] = useState<Challenge[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [newlyEarnedBadges, setNewlyEarnedBadges] = useState<string[]>([]);
  const [showBadgeModal, setShowBadgeModal] = useState(false);
  
  const [dishName, setDishName] = useState("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (session?.user) {
      fetchActiveChallenge();
      fetchMyChallenges();
    }
  }, [session]);

  useEffect(() => {
    if (activeChallenge && activeChallenge.status === "active") {
      const interval = setInterval(() => {
        const now = new Date().getTime();
        const expiresAt = new Date(activeChallenge.expiresAt).getTime();
        const remaining = Math.max(0, Math.floor((expiresAt - now) / 1000));
        setTimeRemaining(remaining);

        if (remaining === 0) {
          fetchActiveChallenge(); // Refresh to check expiration
        }
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [activeChallenge]);

  const fetchActiveChallenge = async () => {
    try {
      const res = await fetch("/api/challenges/active");
      const data = await res.json();
      setActiveChallenge(data.challenge);
      if (data.challenge) {
        const now = new Date().getTime();
        const expiresAt = new Date(data.challenge.expiresAt).getTime();
        setTimeRemaining(Math.max(0, Math.floor((expiresAt - now) / 1000)));
      }
    } catch (error) {
      console.error("Error fetching active challenge:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyChallenges = async () => {
    try {
      const res = await fetch("/api/challenges/my-challenges");
      const data = await res.json();
      setBadges(data.badges || []);
      setChallengeHistory(data.challenges || []);
    } catch (error) {
      console.error("Error fetching challenges:", error);
    }
  };

  const generateChallenge = async () => {
    setGenerating(true);
    try {
      const res = await fetch("/api/challenges/generate", {
        method: "POST"
      });
      const data = await res.json();

      if (res.ok) {
        setActiveChallenge(data.challenge);
        const now = new Date().getTime();
        const expiresAt = new Date(data.challenge.expiresAt).getTime();
        setTimeRemaining(Math.floor((expiresAt - now) / 1000));
      } else {
        alert(data.error || "Failed to generate challenge");
      }
    } catch (error) {
      console.error("Error generating challenge:", error);
      alert("Failed to generate challenge");
    } finally {
      setGenerating(false);
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhoto(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const submitChallenge = async () => {
    if (!activeChallenge || !dishName.trim()) {
      alert("Please enter a dish name");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("challengeId", activeChallenge._id);
      formData.append("dishName", dishName);
      formData.append("description", description);
      if (photo) {
        formData.append("photo", photo);
      }

      const res = await fetch("/api/challenges/submit", {
        method: "POST",
        body: formData
      });

      const data = await res.json();

      if (res.ok) {
        // Store newly earned badges and show modal
        if (data.badges && data.badges.length > 0) {
          setNewlyEarnedBadges(data.badges);
          setShowBadgeModal(true);
        }
        
        // Clear form
        setDishName("");
        setDescription("");
        setPhoto(null);
        setPhotoPreview(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        
        // Refresh data to show updated badges
        await fetchActiveChallenge();
        await fetchMyChallenges();
      } else {
        alert(data.error || "Failed to submit challenge");
      }
    } catch (error) {
      console.error("Error submitting challenge:", error);
      alert("Failed to submit challenge");
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${minutes}:${secs.toString().padStart(2, "0")}`;
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400 mb-4"></div>
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gradient-to-br from-yellow-50 via-orange-50 to-red-50 py-12 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-5xl font-bold text-gray-900 mb-2">
              🧩 Mystery Bag Challenge
            </h1>
            <p className="text-xl text-gray-600">
              Test your culinary creativity with random ingredients!
            </p>
          </div>

          {/* Badge Notification Modal */}
          {showBadgeModal && newlyEarnedBadges.length > 0 && (
            <div 
              className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
              onClick={() => {
                setShowBadgeModal(false);
                // Keep badges highlighted as "new" for 5 more seconds
                setTimeout(() => {
                  setNewlyEarnedBadges([]);
                }, 5000);
              }}
            >
              <div 
                className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full animate-bounce-in"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="text-center">
                  <div className="text-6xl mb-4 animate-pulse">🎉</div>
                  <h2 className="text-3xl font-bold mb-2 text-gray-900">
                    Congratulations!
                  </h2>
                  <p className="text-lg text-gray-600 mb-6">
                    You earned {newlyEarnedBadges.length} new badge{newlyEarnedBadges.length > 1 ? "s" : ""}!
                  </p>
                  
                  <div className="space-y-4 mb-6">
                    {newlyEarnedBadges.map((badgeId) => {
                      const badge = BADGE_INFO[badgeId];
                      if (!badge) return null;
                      return (
                        <div
                          key={badgeId}
                          className="bg-gradient-to-br from-yellow-100 to-orange-100 rounded-xl p-6 border-4 border-yellow-400 transform hover:scale-105 transition-transform"
                        >
                          <div className="text-5xl mb-3 animate-bounce">{badge.icon}</div>
                          <div className="font-bold text-xl mb-2">{badge.name}</div>
                          <div className="text-sm text-gray-600">{badge.description}</div>
                        </div>
                      );
                    })}
                  </div>
                  
                  <button
                    onClick={() => {
                      setShowBadgeModal(false);
                      // Keep badges highlighted as "new" for 5 more seconds
                      setTimeout(() => {
                        setNewlyEarnedBadges([]);
                      }, 5000);
                    }}
                    className="px-8 py-3 bg-gradient-to-r from-yellow-400 to-orange-500 text-black font-bold rounded-lg hover:from-yellow-500 hover:to-orange-600 transition-all transform hover:scale-105 shadow-lg"
                  >
                    Awesome! 🎊
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Badges Section - Always visible */}
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <Trophy className="text-yellow-500" size={28} />
              Your Badges
              {badges.length > 0 && (
                <span className="text-lg font-normal text-gray-500">
                  ({badges.length})
                </span>
              )}
            </h2>
            {badges.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {badges.map((badgeId) => {
                  const badge = BADGE_INFO[badgeId];
                  if (!badge) return null;
                  const isNew = newlyEarnedBadges.includes(badgeId);
                  return (
                    <div
                      key={badgeId}
                      className={`bg-gradient-to-br from-yellow-100 to-orange-100 rounded-lg p-4 text-center border-2 ${
                        isNew ? "border-yellow-500 border-4 animate-pulse" : "border-yellow-300"
                      } transform hover:scale-105 transition-transform`}
                    >
                      <div className="text-4xl mb-2">{badge.icon}</div>
                      <div className="font-bold text-sm">{badge.name}</div>
                      {isNew && (
                        <div className="text-xs text-yellow-600 font-semibold mt-1">NEW!</div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Trophy className="mx-auto mb-3 text-gray-300" size={48} />
                <p className="text-lg">No badges yet. Complete challenges to earn badges!</p>
              </div>
            )}
          </div>

          {/* Active Challenge or Generate Button */}
          {!activeChallenge ? (
            <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
              <div className="mb-6">
                <Sparkles className="mx-auto text-yellow-500" size={64} />
              </div>
              <h2 className="text-3xl font-bold mb-4">Ready for a Challenge?</h2>
              <p className="text-gray-600 mb-8 text-lg">
                Get 3 random ingredients, a time limit, and a theme. Create something amazing!
              </p>
              <button
                onClick={generateChallenge}
                disabled={generating}
                className="px-8 py-4 bg-gradient-to-r from-yellow-400 to-orange-500 text-black font-bold rounded-lg hover:from-yellow-500 hover:to-orange-600 transition-all transform hover:scale-105 shadow-lg text-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {generating ? "Generating Challenge..." : "🎲 Generate Challenge"}
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Challenge Card */}
              <div className="bg-white rounded-2xl shadow-xl p-8">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-3xl font-bold">Active Challenge</h2>
                  {timeRemaining !== null && (
                    <div className={`flex items-center gap-2 text-2xl font-bold ${timeRemaining < 300 ? "text-red-500" : "text-green-500"}`}>
                      <Clock size={28} />
                      {formatTime(timeRemaining)}
                    </div>
                  )}
                </div>

                {/* Theme */}
                <div className="mb-6">
                  <div className="inline-block bg-gradient-to-r from-purple-100 to-pink-100 px-4 py-2 rounded-full">
                    <span className="text-lg font-semibold text-purple-800">
                      🎨 Theme: {activeChallenge.theme}
                    </span>
                  </div>
                </div>

                {/* Ingredients */}
                <div className="mb-6">
                  <h3 className="text-xl font-bold mb-4">Your Mystery Ingredients:</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {activeChallenge.ingredients.map((ingredient, index) => (
                      <div
                        key={index}
                        className="bg-gradient-to-br from-yellow-100 to-orange-100 p-6 rounded-xl text-center border-2 border-yellow-300 transform hover:scale-105 transition-transform"
                      >
                        <div className="text-4xl mb-2">🍽️</div>
                        <div className="text-xl font-bold text-gray-800">{ingredient}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Time Limit */}
                <div className="bg-blue-50 p-4 rounded-lg mb-6">
                  <p className="text-gray-700">
                    <strong>Time Limit:</strong> {activeChallenge.timeLimit} minutes
                  </p>
                </div>

                {/* Submission Form */}
                <div className="border-t pt-6">
                  <h3 className="text-2xl font-bold mb-4">Submit Your Creation</h3>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Dish Name *
                      </label>
                      <input
                        type="text"
                        value={dishName}
                        onChange={(e) => setDishName(e.target.value)}
                        placeholder="What did you create?"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Description
                      </label>
                      <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Tell us about your dish..."
                        rows={4}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Photo of Your Dish
                      </label>
                      <div className="flex items-center gap-4">
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
                        >
                          <Camera size={20} />
                          {photo ? "Change Photo" : "Upload Photo"}
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoChange}
                          className="hidden"
                        />
                        {photoPreview && (
                          <img
                            src={photoPreview}
                            alt="Preview"
                            className="w-24 h-24 object-cover rounded-lg"
                          />
                        )}
                      </div>
                    </div>

                    <button
                      onClick={submitChallenge}
                      disabled={submitting || !dishName.trim()}
                      className="w-full px-6 py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all transform hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {submitting ? "Submitting..." : "✅ Submit Challenge"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Challenge History */}
          <div className="mt-8">
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="w-full px-6 py-4 bg-white rounded-2xl shadow-lg text-left font-bold text-xl hover:bg-gray-50 transition"
            >
              {showHistory ? "▼" : "▶"} Challenge History ({challengeHistory.length})
            </button>

            {showHistory && (
              <div className="mt-4 space-y-4">
                {challengeHistory.length === 0 ? (
                  <div className="bg-white rounded-lg p-8 text-center text-gray-500">
                    No challenges completed yet. Start your first challenge!
                  </div>
                ) : (
                  challengeHistory.map((challenge) => (
                    <div
                      key={challenge._id}
                      className="bg-white rounded-xl shadow-md p-6"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            {challenge.status === "completed" ? (
                              <CheckCircle className="text-green-500" size={20} />
                            ) : (
                              <XCircle className="text-red-500" size={20} />
                            )}
                            <span className="font-bold text-lg">
                              {challenge.submission?.dishName || "Unnamed Dish"}
                            </span>
                          </div>
                          <p className="text-sm text-gray-500">
                            Theme: {challenge.theme} | Time Limit: {challenge.timeLimit} min
                          </p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                          challenge.status === "completed"
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                        }`}>
                          {challenge.status}
                        </span>
                      </div>

                      <div className="mb-4">
                        <p className="text-sm font-medium text-gray-700 mb-2">Ingredients:</p>
                        <div className="flex flex-wrap gap-2">
                          {challenge.ingredients.map((ing, idx) => (
                            <span
                              key={idx}
                              className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm"
                            >
                              {ing}
                            </span>
                          ))}
                        </div>
                      </div>

                      {challenge.submission && (
                        <div>
                          {challenge.submission.description && (
                            <p className="text-gray-600 mb-2">{challenge.submission.description}</p>
                          )}
                          {challenge.submission.photo && (
                            <img
                              src={challenge.submission.photo}
                              alt={challenge.submission.dishName}
                              className="w-full max-w-md rounded-lg"
                            />
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}

