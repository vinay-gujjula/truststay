'use client';

import { useState, useEffect } from 'react';
import './globals.css';

/* ═══════════════════════════════════════════
   DESIGN TOKENS
   ═══════════════════════════════════════════ */
const T = {
  bg: '#0a0e1a',
  card: '#111827',
  cardHover: '#161f30',
  border: '#1e2d45',
  muted: '#64748b',
  text: '#e2e8f0',
  textBright: '#f8fafc',
  amber: '#f59e0b',
  amberDark: '#b45309',
  green: '#10b981',
  red: '#ef4444',
  orange: '#f97316',
  heading: "'Playfair Display', serif",
  body: "'DM Sans', sans-serif",
  radius: '14px',
  radiusSm: '10px',
  radiusXs: '8px',
};

/* ═══════════════════════════════════════════
   MAIN PAGE COMPONENT
   ═══════════════════════════════════════════ */
export default function Home() {
  const [mode, setMode] = useState('paste');
  const [reviews, setReviews] = useState('');
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [usage, setUsage] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState(null);

  // Handle payment status from URL params
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const payment = params.get('payment');
    if (payment === 'success' || payment === 'cancelled') {
      setPaymentStatus(payment);
      window.history.replaceState({}, '', window.location.pathname);
      const timer = setTimeout(() => setPaymentStatus(null), 6000);
      return () => clearTimeout(timer);
    }
  }, []);

  // Analyze handler
  const handleAnalyze = async () => {
    setError('');
    setResult(null);
    setLoading(true);

    try {
      const body =
        mode === 'paste'
          ? { mode: 'paste', reviews }
          : { mode: 'url', url };

      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.error === 'free_limit_reached') {
          setUsage(data.usage);
        }
        setError(data.message || 'Something went wrong');
        return;
      }

      setResult(data.analysis);
      if (data.usage) setUsage(data.usage);
    } catch (err) {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  // Upgrade handler
  const handleUpgrade = async () => {
    try {
      const res = await fetch('/api/create-checkout', { method: 'POST' });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else setError('Could not start checkout. Please try again.');
    } catch {
      setError('Network error during checkout.');
    }
  };

  const resetAnalysis = () => {
    setResult(null);
    setError('');
  };

  /* ─── Score Ring Color ─── */
  const getScoreColor = (score) => {
    if (score >= 75) return T.green;
    if (score >= 50) return T.orange;
    return T.red;
  };

  const getVerdictBg = (score) => {
    if (score >= 75) return 'rgba(16,185,129,0.15)';
    if (score >= 50) return 'rgba(249,115,22,0.15)';
    return 'rgba(239,68,68,0.15)';
  };

  /* ═══════════════════════════════════════════
     RENDER
     ═══════════════════════════════════════════ */
  return (
    <div style={{ minHeight: '100vh', background: T.bg }}>
      {/* ── Payment Banners ── */}
      {paymentStatus === 'success' && (
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(16,185,129,0.15), rgba(16,185,129,0.05))',
            border: `1px solid ${T.green}`,
            color: T.green,
            padding: '16px 24px',
            textAlign: 'center',
            fontWeight: 600,
            fontSize: '15px',
            animation: 'slideDown 0.4s ease',
          }}
        >
          🎉 Payment successful! You now have unlimited trust reports. Welcome to Pro!
        </div>
      )}
      {paymentStatus === 'cancelled' && (
        <div
          style={{
            background: 'rgba(100,116,139,0.1)',
            border: `1px solid ${T.muted}`,
            color: T.muted,
            padding: '16px 24px',
            textAlign: 'center',
            fontWeight: 500,
            fontSize: '15px',
            animation: 'slideDown 0.4s ease',
          }}
        >
          Payment was cancelled. You can upgrade anytime from below.
        </div>
      )}

      {/* ── Usage Warning Banner ── */}
      {usage && usage.remaining <= 1 && !result && (
        <div
          style={{
            background:
              usage.remaining === 0
                ? 'linear-gradient(135deg, rgba(239,68,68,0.12), rgba(239,68,68,0.04))'
                : 'linear-gradient(135deg, rgba(249,115,22,0.12), rgba(249,115,22,0.04))',
            border: `1px solid ${usage.remaining === 0 ? T.red : T.orange}`,
            color: usage.remaining === 0 ? T.red : T.orange,
            padding: '14px 24px',
            textAlign: 'center',
            fontSize: '14px',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            animation: 'slideDown 0.4s ease',
          }}
        >
          <span>
            {usage.remaining === 0
              ? "🚫 You\u0027ve used all 3 free reports this month."
              : `⚠️ You have ${usage.remaining} free report remaining this month.`}
          </span>
          <button
            onClick={handleUpgrade}
            style={{
              background: usage.remaining === 0 ? T.red : T.orange,
              color: '#fff',
              border: 'none',
              padding: '6px 16px',
              borderRadius: '6px',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer',
              fontFamily: T.body,
            }}
          >
            Upgrade to Pro — $7/mo
          </button>
        </div>
      )}

      {/* ══════════════ HEADER ══════════════ */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '20px clamp(16px, 5vw, 48px)',
          borderBottom: `1px solid ${T.border}`,
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #f59e0b, #d97706)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '20px',
              boxShadow: '0 4px 16px rgba(245,158,11,0.3)',
            }}
          >
            🔍
          </div>
          <div>
            <h1
              style={{
                fontFamily: T.heading,
                fontSize: 'clamp(20px, 3vw, 26px)',
                fontWeight: 700,
                color: T.textBright,
                lineHeight: 1.2,
              }}
            >
              TrustStay
            </h1>
            <p
              style={{
                fontSize: '13px',
                color: T.muted,
                marginTop: '2px',
              }}
            >
              AI-powered Airbnb review analysis
            </p>
          </div>
        </div>

        <button
          id="upgrade-header-btn"
          onClick={handleUpgrade}
          style={{
            background: 'linear-gradient(135deg, rgba(245,158,11,0.12), rgba(245,158,11,0.04))',
            border: `1px solid rgba(245,158,11,0.3)`,
            color: T.amber,
            padding: '10px 20px',
            borderRadius: T.radiusXs,
            fontWeight: 600,
            fontSize: '14px',
            cursor: 'pointer',
            fontFamily: T.body,
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background =
              'linear-gradient(135deg, rgba(245,158,11,0.2), rgba(245,158,11,0.1))';
            e.currentTarget.style.borderColor = 'rgba(245,158,11,0.5)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background =
              'linear-gradient(135deg, rgba(245,158,11,0.12), rgba(245,158,11,0.04))';
            e.currentTarget.style.borderColor = 'rgba(245,158,11,0.3)';
          }}
        >
          ✨ Pro — $7/mo
        </button>
      </header>

      {/* ══════════════ MAIN CONTENT ══════════════ */}
      <main
        style={{
          maxWidth: '720px',
          margin: '0 auto',
          padding: '40px clamp(16px, 5vw, 24px) 80px',
        }}
      >
        {/* ── Show Results or Input ── */}
        {result ? (
          <ResultsView
            result={result}
            usage={usage}
            onReset={resetAnalysis}
            onUpgrade={handleUpgrade}
            getScoreColor={getScoreColor}
            getVerdictBg={getVerdictBg}
          />
        ) : loading ? (
          <LoadingView />
        ) : (
          <>
            {/* ── Hero ── */}
            <div
              style={{
                textAlign: 'center',
                marginBottom: '40px',
                animation: 'fadeIn 0.6s ease',
              }}
            >
              <div
                style={{
                  display: 'inline-block',
                  background: 'linear-gradient(135deg, rgba(245,158,11,0.12), rgba(245,158,11,0.04))',
                  border: '1px solid rgba(245,158,11,0.2)',
                  borderRadius: '100px',
                  padding: '8px 20px',
                  fontSize: '13px',
                  color: T.amber,
                  fontWeight: 500,
                  marginBottom: '24px',
                }}
              >
                🔥 Don't get burned on your next trip
              </div>

              <h2
                style={{
                  fontFamily: T.heading,
                  fontSize: 'clamp(32px, 6vw, 52px)',
                  fontWeight: 700,
                  lineHeight: 1.15,
                  marginBottom: '18px',
                  background: 'linear-gradient(135deg, #ffffff, #f59e0b)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}
              >
                Know the Truth
                <br />
                Before You Book
              </h2>

              <p
                style={{
                  fontSize: 'clamp(15px, 2vw, 17px)',
                  color: T.muted,
                  maxWidth: '520px',
                  margin: '0 auto',
                  lineHeight: 1.7,
                }}
              >
                Paste Airbnb reviews or drop a listing URL — our AI detects fake
                reviews, hidden red flags, and gives you a trust score so you
                book with confidence.
              </p>
            </div>

            {/* ── Input Card ── */}
            <div
              style={{
                background: T.card,
                border: `1px solid ${T.border}`,
                borderRadius: T.radius,
                padding: 'clamp(20px, 4vw, 32px)',
                marginBottom: '32px',
                animation: 'fadeIn 0.6s ease 0.15s both',
              }}
            >
              {/* Tabs */}
              <div
                style={{
                  display: 'flex',
                  gap: '4px',
                  background: 'rgba(30,45,69,0.5)',
                  borderRadius: T.radiusXs,
                  padding: '4px',
                  marginBottom: '24px',
                }}
              >
                {[
                  { id: 'paste', label: '📋 Paste Reviews' },
                  { id: 'url', label: '🔗 Airbnb URL' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    id={`tab-${tab.id}`}
                    onClick={() => {
                      setMode(tab.id);
                      setError('');
                    }}
                    style={{
                      flex: 1,
                      padding: '12px 16px',
                      border: 'none',
                      borderRadius: '6px',
                      background:
                        mode === tab.id
                          ? 'rgba(245,158,11,0.12)'
                          : 'transparent',
                      color: mode === tab.id ? T.amber : T.muted,
                      fontWeight: mode === tab.id ? 600 : 400,
                      fontSize: '14px',
                      cursor: 'pointer',
                      fontFamily: T.body,
                      transition: 'all 0.2s ease',
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Paste Mode */}
              {mode === 'paste' && (
                <textarea
                  id="reviews-input"
                  value={reviews}
                  onChange={(e) => setReviews(e.target.value)}
                  placeholder={`Paste Airbnb reviews here...\n\nExample:\n"Great place! Loved the view. Host was very responsive and the apartment was exactly as pictured. Would definitely stay again."\n\n"The location was perfect — walking distance to everything. Clean, modern, and the check-in process was seamless."`}
                  style={{
                    width: '100%',
                    minHeight: '200px',
                    background: 'rgba(10,14,26,0.6)',
                    border: `1px solid ${T.border}`,
                    borderRadius: T.radiusSm,
                    padding: '16px',
                    color: T.text,
                    fontSize: '14px',
                    fontFamily: T.body,
                    lineHeight: 1.7,
                    resize: 'vertical',
                    outline: 'none',
                    transition: 'border-color 0.2s ease',
                  }}
                  onFocus={(e) =>
                    (e.target.style.borderColor = 'rgba(245,158,11,0.4)')
                  }
                  onBlur={(e) => (e.target.style.borderColor = T.border)}
                />
              )}

              {/* URL Mode */}
              {mode === 'url' && (
                <div>
                  <input
                    id="url-input"
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://www.airbnb.com/rooms/12345678"
                    style={{
                      width: '100%',
                      background: 'rgba(10,14,26,0.6)',
                      border: `1px solid ${T.border}`,
                      borderRadius: T.radiusSm,
                      padding: '16px',
                      color: T.text,
                      fontSize: '15px',
                      fontFamily: T.body,
                      outline: 'none',
                      transition: 'border-color 0.2s ease',
                    }}
                    onFocus={(e) =>
                      (e.target.style.borderColor = 'rgba(245,158,11,0.4)')
                    }
                    onBlur={(e) => (e.target.style.borderColor = T.border)}
                  />
                  <p
                    style={{
                      fontSize: '12px',
                      color: T.muted,
                      marginTop: '10px',
                      lineHeight: 1.5,
                    }}
                  >
                    ℹ️ URL mode uses the Decodo Scraper API to fetch reviews
                    directly from Airbnb. Make sure DECODO_API_KEY is configured.
                  </p>
                </div>
              )}

              {/* Error Display */}
              {error && (
                <div
                  style={{
                    background: 'rgba(239,68,68,0.08)',
                    border: `1px solid rgba(239,68,68,0.25)`,
                    borderRadius: T.radiusXs,
                    padding: '14px 18px',
                    marginTop: '16px',
                    color: '#fca5a5',
                    fontSize: '14px',
                    lineHeight: 1.5,
                    animation: 'fadeIn 0.3s ease',
                  }}
                >
                  {error}
                </div>
              )}

              {/* Submit Button */}
              <button
                id="analyze-btn"
                onClick={handleAnalyze}
                disabled={
                  loading ||
                  (mode === 'paste' && reviews.trim().length < 10) ||
                  (mode === 'url' && !url.trim())
                }
                style={{
                  width: '100%',
                  marginTop: '20px',
                  padding: '16px 24px',
                  background:
                    loading ||
                    (mode === 'paste' && reviews.trim().length < 10) ||
                    (mode === 'url' && !url.trim())
                      ? 'rgba(245,158,11,0.15)'
                      : 'linear-gradient(135deg, #f59e0b, #d97706)',
                  border: 'none',
                  borderRadius: T.radiusSm,
                  color:
                    loading ||
                    (mode === 'paste' && reviews.trim().length < 10) ||
                    (mode === 'url' && !url.trim())
                      ? 'rgba(245,158,11,0.4)'
                      : '#000',
                  fontWeight: 700,
                  fontSize: '16px',
                  cursor:
                    loading ||
                    (mode === 'paste' && reviews.trim().length < 10) ||
                    (mode === 'url' && !url.trim())
                      ? 'not-allowed'
                      : 'pointer',
                  fontFamily: T.body,
                  transition: 'all 0.25s ease',
                  boxShadow:
                    loading ||
                    (mode === 'paste' && reviews.trim().length < 10) ||
                    (mode === 'url' && !url.trim())
                      ? 'none'
                      : '0 4px 20px rgba(245,158,11,0.3)',
                }}
              >
                ✨ Analyze Trust Score
              </button>

              {/* Free tier notice */}
              <p
                style={{
                  textAlign: 'center',
                  fontSize: '13px',
                  color: T.muted,
                  marginTop: '14px',
                }}
              >
                Free: 3 reports/month •{' '}
                <span
                  onClick={handleUpgrade}
                  style={{
                    color: T.amber,
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    textUnderlineOffset: '3px',
                  }}
                >
                  Upgrade for unlimited
                </span>
              </p>
            </div>

            {/* ── How It Works ── */}
            <HowItWorks />
          </>
        )}
      </main>

      {/* ══════════════ FOOTER ══════════════ */}
      <footer
        style={{
          borderTop: `1px solid ${T.border}`,
          padding: '24px',
          textAlign: 'center',
          color: T.muted,
          fontSize: '13px',
        }}
      >
        © {new Date().getFullYear()} TrustStay · AI-Powered Airbnb Trust
        Analysis
      </footer>
    </div>
  );
}

/* ═══════════════════════════════════════════
   LOADING VIEW
   ═══════════════════════════════════════════ */
function LoadingView() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '80px 24px',
        animation: 'fadeIn 0.4s ease',
      }}
    >
      <div
        style={{
          background: T.card,
          border: `1px solid ${T.border}`,
          borderRadius: T.radius,
          padding: '48px 40px',
          textAlign: 'center',
          maxWidth: '400px',
          width: '100%',
        }}
      >
        <div
          style={{
            fontSize: '48px',
            animation: 'spin 2s linear infinite',
            marginBottom: '24px',
            display: 'inline-block',
          }}
        >
          ⚙️
        </div>
        <h3
          style={{
            fontFamily: T.heading,
            fontSize: '22px',
            fontWeight: 600,
            color: T.textBright,
            marginBottom: '12px',
          }}
        >
          Analyzing Reviews
        </h3>
        <p
          style={{
            color: T.muted,
            fontSize: '15px',
            lineHeight: 1.6,
          }}
        >
          AI is reading every review for patterns, fake signals, and red
          flags...
        </p>
        <div
          style={{
            marginTop: '28px',
            height: '4px',
            borderRadius: '4px',
            background: 'rgba(245,158,11,0.1)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              width: '60%',
              borderRadius: '4px',
              background: 'linear-gradient(90deg, #f59e0b, #d97706, #f59e0b)',
              backgroundSize: '200% 100%',
              animation: 'shimmer 1.5s ease infinite',
            }}
          />
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   RESULTS VIEW
   ═══════════════════════════════════════════ */
function ResultsView({
  result,
  usage,
  onReset,
  onUpgrade,
  getScoreColor,
  getVerdictBg,
}) {
  const score = result.trustScore ?? 0;
  const color = getScoreColor(score);
  const circumference = 2 * Math.PI * 54;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div style={{ animation: 'fadeIn 0.5s ease' }}>
      {/* Score Card */}
      <div
        style={{
          background: T.card,
          border: `1px solid ${T.border}`,
          borderRadius: T.radius,
          padding: 'clamp(28px, 5vw, 40px)',
          textAlign: 'center',
          marginBottom: '20px',
        }}
      >
        {/* SVG Ring */}
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <svg width="140" height="140" viewBox="0 0 120 120">
            {/* Background ring */}
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="8"
            />
            {/* Score ring */}
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke={color}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              transform="rotate(-90 60 60)"
              style={{
                animation: 'ringDraw 1.2s ease forwards',
                filter: `drop-shadow(0 0 8px ${color}40)`,
              }}
            />
            {/* Score Number */}
            <text
              x="60"
              y="56"
              textAnchor="middle"
              dominantBaseline="middle"
              fill={T.textBright}
              fontFamily={T.heading}
              fontSize="36"
              fontWeight="700"
            >
              {score}
            </text>
            <text
              x="60"
              y="78"
              textAnchor="middle"
              fill={T.muted}
              fontFamily={T.body}
              fontSize="11"
              fontWeight="500"
            >
              Trust Score
            </text>
          </svg>
        </div>

        {/* Verdict */}
        <div
          style={{
            display: 'inline-block',
            background: getVerdictBg(score),
            border: `1px solid ${color}30`,
            color: color,
            padding: '8px 20px',
            borderRadius: '100px',
            fontSize: '14px',
            fontWeight: 600,
            marginTop: '20px',
          }}
        >
          {score >= 75 ? '✅' : score >= 50 ? '⚠️' : '🚨'} {result.verdict}
        </div>

        <p
          style={{
            color: T.muted,
            fontSize: '13px',
            marginTop: '16px',
          }}
        >
          Based on {result.reviewsAnalyzed || 'multiple'} reviews analyzed
        </p>
      </div>

      {/* Red Flags */}
      {result.redFlags && result.redFlags.length > 0 && (
        <div
          style={{
            background: T.card,
            border: `1px solid #2d1515`,
            borderRadius: T.radius,
            padding: 'clamp(20px, 4vw, 28px)',
            marginBottom: '16px',
            animation: 'fadeIn 0.5s ease 0.1s both',
          }}
        >
          <h3
            style={{
              fontFamily: T.heading,
              fontSize: '18px',
              fontWeight: 600,
              color: T.red,
              marginBottom: '16px',
            }}
          >
            🚩 Red Flags Detected
          </h3>
          {result.redFlags.map((flag, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                padding: '10px 0',
                borderTop: i > 0 ? `1px solid rgba(239,68,68,0.1)` : 'none',
              }}
            >
              <span
                style={{
                  color: T.red,
                  fontWeight: 700,
                  fontSize: '14px',
                  flexShrink: 0,
                  marginTop: '1px',
                }}
              >
                ✕
              </span>
              <span
                style={{ color: '#fca5a5', fontSize: '14px', lineHeight: 1.6 }}
              >
                {flag}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Fake Review Signals */}
      {result.fakeReviewSignals && result.fakeReviewSignals.length > 0 && (
        <div
          style={{
            background: T.card,
            border: `1px solid #2d2015`,
            borderRadius: T.radius,
            padding: 'clamp(20px, 4vw, 28px)',
            marginBottom: '16px',
            animation: 'fadeIn 0.5s ease 0.2s both',
          }}
        >
          <h3
            style={{
              fontFamily: T.heading,
              fontSize: '18px',
              fontWeight: 600,
              color: T.orange,
              marginBottom: '16px',
            }}
          >
            🤖 Fake Review Signals
          </h3>
          {result.fakeReviewSignals.map((signal, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                padding: '10px 0',
                borderTop:
                  i > 0 ? `1px solid rgba(249,115,22,0.1)` : 'none',
              }}
            >
              <span
                style={{
                  color: T.orange,
                  fontWeight: 700,
                  fontSize: '14px',
                  flexShrink: 0,
                  marginTop: '1px',
                }}
              >
                ⚠
              </span>
              <span
                style={{ color: '#fed7aa', fontSize: '14px', lineHeight: 1.6 }}
              >
                {signal}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Genuine Positives */}
      {result.positives && result.positives.length > 0 && (
        <div
          style={{
            background: T.card,
            border: `1px solid #0d2818`,
            borderRadius: T.radius,
            padding: 'clamp(20px, 4vw, 28px)',
            marginBottom: '16px',
            animation: 'fadeIn 0.5s ease 0.3s both',
          }}
        >
          <h3
            style={{
              fontFamily: T.heading,
              fontSize: '18px',
              fontWeight: 600,
              color: T.green,
              marginBottom: '16px',
            }}
          >
            ✅ Genuine Positives
          </h3>
          {result.positives.map((positive, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                padding: '10px 0',
                borderTop:
                  i > 0 ? `1px solid rgba(16,185,129,0.1)` : 'none',
              }}
            >
              <span
                style={{
                  color: T.green,
                  fontWeight: 700,
                  fontSize: '14px',
                  flexShrink: 0,
                  marginTop: '1px',
                }}
              >
                ✓
              </span>
              <span
                style={{ color: '#a7f3d0', fontSize: '14px', lineHeight: 1.6 }}
              >
                {positive}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Recommendation */}
      {result.recommendation && (
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(245,158,11,0.08), rgba(245,158,11,0.02))',
            border: `1px solid rgba(245,158,11,0.2)`,
            borderRadius: T.radius,
            padding: 'clamp(20px, 4vw, 28px)',
            marginBottom: '28px',
            animation: 'fadeIn 0.5s ease 0.4s both',
          }}
        >
          <h3
            style={{
              fontFamily: T.heading,
              fontSize: '18px',
              fontWeight: 600,
              color: T.amber,
              marginBottom: '14px',
            }}
          >
            💡 Recommendation
          </h3>
          <p
            style={{
              color: '#fef3c7',
              fontSize: '15px',
              lineHeight: 1.7,
            }}
          >
            {result.recommendation}
          </p>
        </div>
      )}

      {/* Action Buttons */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          flexWrap: 'wrap',
          animation: 'fadeIn 0.5s ease 0.5s both',
        }}
      >
        <button
          id="analyze-another-btn"
          onClick={onReset}
          style={{
            flex: 1,
            minWidth: '180px',
            padding: '14px 24px',
            background: 'transparent',
            border: `1px solid ${T.border}`,
            borderRadius: T.radiusSm,
            color: T.text,
            fontWeight: 600,
            fontSize: '15px',
            cursor: 'pointer',
            fontFamily: T.body,
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = T.muted;
            e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = T.border;
            e.currentTarget.style.background = 'transparent';
          }}
        >
          ← Analyze Another
        </button>
        <button
          id="upgrade-results-btn"
          onClick={onUpgrade}
          style={{
            flex: 1,
            minWidth: '180px',
            padding: '14px 24px',
            background: 'linear-gradient(135deg, #f59e0b, #d97706)',
            border: 'none',
            borderRadius: T.radiusSm,
            color: '#000',
            fontWeight: 700,
            fontSize: '15px',
            cursor: 'pointer',
            fontFamily: T.body,
            boxShadow: '0 4px 20px rgba(245,158,11,0.3)',
            transition: 'all 0.2s ease',
          }}
        >
          ✨ Upgrade Pro $7/mo
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   HOW IT WORKS SECTION
   ═══════════════════════════════════════════ */
function HowItWorks() {
  const steps = [
    {
      icon: '📋',
      title: 'Paste Reviews',
      desc: 'Copy reviews from any Airbnb listing or drop the URL directly.',
    },
    {
      icon: '🤖',
      title: 'AI Detects Patterns',
      desc: 'Our AI reads every word, detecting fake signals, vague praise, and suspicious patterns.',
    },
    {
      icon: '🛡️',
      title: 'Get Trust Score',
      desc: 'Receive a 0-100 trust score with red flags, fake signals, and a plain English recommendation.',
    },
  ];

  return (
    <div style={{ animation: 'fadeIn 0.6s ease 0.3s both' }}>
      <h3
        style={{
          fontFamily: T.heading,
          fontSize: '22px',
          fontWeight: 600,
          color: T.textBright,
          textAlign: 'center',
          marginBottom: '28px',
        }}
      >
        How It Works
      </h3>
      <div
        style={{
          display: 'flex',
          gap: '16px',
          flexWrap: 'wrap',
        }}
      >
        {steps.map((step, i) => (
          <div
            key={i}
            style={{
              flex: '1 1 200px',
              background: T.card,
              border: `1px solid ${T.border}`,
              borderRadius: T.radius,
              padding: '28px 22px',
              textAlign: 'center',
              transition: 'all 0.25s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'rgba(245,158,11,0.3)';
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.boxShadow =
                '0 8px 30px rgba(0,0,0,0.3)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = T.border;
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: '14px',
                background: 'rgba(245,158,11,0.08)',
                border: '1px solid rgba(245,158,11,0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '24px',
                margin: '0 auto 18px',
              }}
            >
              {step.icon}
            </div>
            <h4
              style={{
                fontFamily: T.heading,
                fontSize: '16px',
                fontWeight: 600,
                color: T.textBright,
                marginBottom: '10px',
              }}
            >
              {step.title}
            </h4>
            <p
              style={{
                color: T.muted,
                fontSize: '13px',
                lineHeight: 1.6,
              }}
            >
              {step.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
