'use client'

import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'

const RINGS_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8]

function getBadgeClass(reason) {
  if (!reason) return 'badge badge-other'
  const r = reason.toLowerCase()
  if (r.includes('part') || r.includes('inquiry')) return 'badge badge-inquiry'
  if (r.includes('order') || r.includes('status')) return 'badge badge-order'
  return 'badge badge-other'
}

function formatDate(ts) {
  if (!ts) return '—'
  const d = new Date(ts)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
    ' ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function formatDuration(secs) {
  if (!secs) return '—'
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return m > 0 ? `${m}m ${s}s` : `${s}s`
}

export default function Dashboard() {
  const [calls, setCalls] = useState([])
  const [settings, setSettings] = useState({ is_enabled: true, pickup_after_rings: 3 })
  const [loading, setLoading] = useState(true)
  const [settingsSaving, setSettingsSaving] = useState(false)
  const [expandedRow, setExpandedRow] = useState(null)
  const [error, setError] = useState(null)
  const [savedMsg, setSavedMsg] = useState('')
  const [selectedCall, setSelectedCall] = useState(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [callsRes, settingsRes] = await Promise.all([
        supabase.from('Call_Logs').select('*').order('created_at', { ascending: false }),
        supabase.from('agent_settings').select('*').eq('id', 1).single()
      ])
      if (callsRes.error) throw callsRes.error
      if (settingsRes.error) throw settingsRes.error
      setCalls(callsRes.data || [])
      setSettings(settingsRes.data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  async function saveSettings(newSettings) {
    setSettingsSaving(true)
    setSavedMsg('')
    try {
      const { error } = await supabase
        .from('agent_settings')
        .update(newSettings)
        .eq('id', 1)
      if (error) throw error
      setSettings(newSettings)
      setSavedMsg('Saved.')
      setTimeout(() => setSavedMsg(''), 2000)
    } catch (err) {
      setError(err.message)
    } finally {
      setSettingsSaving(false)
    }
  }

  function toggleAgent() {
    const updated = { ...settings, is_enabled: !settings.is_enabled }
    saveSettings(updated)
  }

  function changeRings(rings) {
    const updated = { ...settings, pickup_after_rings: rings }
    saveSettings(updated)
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--paper)' }}>

      {/* Header */}
      <header style={{
        borderBottom: '2px solid var(--ink)',
        padding: '0 32px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: '56px',
      }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '16px' }}>
          <span style={{ fontFamily: 'Georgia, serif', fontSize: '18px', fontWeight: 'bold', letterSpacing: '-0.02em' }}>
            KEEGAN'S AUTO PARTS
          </span>
          <span style={{ color: 'var(--muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            Agent Dashboard
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{
            width: '8px', height: '8px', borderRadius: '50%',
            background: settings.is_enabled ? 'var(--success)' : 'var(--muted)',
            display: 'inline-block'
          }} />
          <span style={{ fontSize: '11px', color: settings.is_enabled ? 'var(--success)' : 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Agent {settings.is_enabled ? 'Active' : 'Off'}
          </span>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', minHeight: 'calc(100vh - 56px)' }}>

        {/* Sidebar */}
        <aside style={{ borderRight: '1px solid var(--border)', padding: '32px 24px' }}>

          <div style={{ marginBottom: '40px' }}>
            <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--muted)', marginBottom: '16px' }}>
              Agent Control
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '13px' }}>Answer calls</span>
              <div
                className={`toggle-track ${settings.is_enabled ? 'on' : ''}`}
                onClick={toggleAgent}
              >
                <div className="toggle-thumb" />
              </div>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--muted)', lineHeight: 1.5 }}>
              {settings.is_enabled
                ? 'AI agent will answer incoming calls.'
                : 'Agent is off. Calls ring through normally.'}
            </div>
          </div>

          <div style={{ marginBottom: '40px' }}>
            <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--muted)', marginBottom: '16px' }}>
              Pickup Delay
            </div>
            <div style={{ fontSize: '12px', marginBottom: '12px' }}>
              Answer after <strong>{settings.pickup_after_rings}</strong> {settings.pickup_after_rings === 1 ? 'ring' : 'rings'}
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {RINGS_OPTIONS.map(n => (
                <button
                  key={n}
                  onClick={() => changeRings(n)}
                  style={{
                    width: '32px', height: '32px',
                    border: `1px solid ${settings.pickup_after_rings === n ? 'var(--ink)' : 'var(--border)'}`,
                    background: settings.pickup_after_rings === n ? 'var(--ink)' : 'transparent',
                    color: settings.pickup_after_rings === n ? 'var(--paper)' : 'var(--ink)',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontFamily: 'Courier New, monospace',
                    transition: 'all 0.15s',
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '10px' }}>
              If no one answers after this many rings, the agent picks up.
            </div>
          </div>

          {settingsSaving && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: 'var(--muted)' }}>
              <span className="spinner" /> Saving...
            </div>
          )}
          {savedMsg && (
            <div style={{ fontSize: '11px', color: 'var(--success)' }}>{savedMsg}</div>
          )}

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '24px', marginTop: '16px' }}>
            <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--muted)', marginBottom: '12px' }}>
              Summary
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--muted)', fontSize: '12px' }}>Total calls</span>
                <span style={{ fontSize: '12px', fontWeight: 'bold' }}>{calls.length}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--muted)', fontSize: '12px' }}>Part inquiries</span>
                <span style={{ fontSize: '12px' }}>
                  {calls.filter(c => c.call_reason?.toLowerCase().includes('part')).length}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--muted)', fontSize: '12px' }}>Order status</span>
                <span style={{ fontSize: '12px' }}>
                  {calls.filter(c => c.call_reason?.toLowerCase().includes('order')).length}
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={fetchData}
            style={{
              marginTop: '32px',
              width: '100%',
              padding: '8px',
              border: '1px solid var(--border)',
              background: 'transparent',
              cursor: 'pointer',
              fontFamily: 'Courier New, monospace',
              fontSize: '11px',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--muted)',
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => { e.target.style.borderColor = 'var(--ink)'; e.target.style.color = 'var(--ink)' }}
            onMouseLeave={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.color = 'var(--muted)' }}
          >
            ↻ Refresh
          </button>
        </aside>

        {/* Main content */}
        <main style={{ padding: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '24px' }}>
            <div>
              <h1 style={{ fontFamily: 'Georgia, serif', fontSize: '22px', fontWeight: 'normal', marginBottom: '4px' }}>
                Call Log
              </h1>
              <div style={{ fontSize: '11px', color: 'var(--muted)' }}>
                Click any row to expand details
              </div>
            </div>
          </div>

          {error && (
            <div style={{
              padding: '12px 16px',
              border: '1px solid var(--accent)',
              color: 'var(--accent)',
              fontSize: '12px',
              marginBottom: '16px',
            }}>
              Error: {error}
            </div>
          )}

          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '40px 0', color: 'var(--muted)' }}>
              <span className="spinner" />
              <span>Loading call log...</span>
            </div>
          ) : calls.length === 0 ? (
            <div style={{
              padding: '60px 0',
              textAlign: 'center',
              color: 'var(--muted)',
              borderTop: '1px solid var(--border)',
              borderBottom: '1px solid var(--border)',
            }}>
              <div style={{ fontSize: '24px', marginBottom: '8px' }}>—</div>
              <div>No calls recorded yet.</div>
              <div style={{ fontSize: '11px', marginTop: '4px' }}>Calls handled by the agent will appear here.</div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Caller</th>
                    <th>Shop</th>
                    <th>Reason</th>
                    <th>Part / Order</th>
                    <th>Callback #</th>
                    <th>Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {calls.map((call) => (
                    <>
                      <tr
                        key={call.id}
                        className={expandedRow === call.id ? 'expanded' : ''}
                        onClick={() => setExpandedRow(expandedRow === call.id ? null : call.id)}
                      >
                        <td style={{ color: 'var(--muted)', whiteSpace: 'nowrap' }}>{formatDate(call.created_at)}</td>
                        <td><strong>{call.caller_name || '—'}</strong></td>
                        <td>{call.shop_name || '—'}</td>
                        <td>
                          <span className={getBadgeClass(call.call_reason)}>
                            {call.call_reason || 'Unknown'}
                          </span>
                        </td>
                        <td style={{ color: 'var(--muted)' }}>
                          {call.part_details !== 'Not provided' ? call.part_details :
                           call.order_number !== 'Not provided' ? call.order_number : '—'}
                        </td>
                        <td>{call.callback_number !== 'Not provided' ? call.callback_number : '—'}</td>
                        <td style={{ color: 'var(--muted)' }}>{formatDuration(call.call_duration_seconds)}</td>
                      </tr>
                      {expandedRow === call.id && (
                        <tr key={`${call.id}-expanded`}>
                          <td colSpan={7} style={{
                            background: '#eeebdf',
                            padding: '16px 12px',
                            borderBottom: '2px solid var(--border)',
                          }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                              <div>
                                <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--muted)', marginBottom: '8px' }}>Summary</div>
                                <div style={{ fontSize: '12px', lineHeight: 1.6 }}>{call.summary || 'No summary available.'}</div>
                              </div>
                              <div>
                                <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--muted)', marginBottom: '8px' }}>Details</div>
                                <div style={{ fontSize: '12px', lineHeight: 1.8 }}>
                                  <div><span style={{ color: 'var(--muted)' }}>Part:</span> {call.part_details || '—'}</div>
                                  <div><span style={{ color: 'var(--muted)' }}>Order #:</span> {call.order_number || '—'}</div>
                                  <div><span style={{ color: 'var(--muted)' }}>Callback:</span> {call.callback_number || '—'}</div>
                                </div>
                                {call.transcript && (
                                  <details style={{ marginTop: '12px' }}>
                                    <summary style={{ fontSize: '11px', cursor: 'pointer', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                                      View transcript
                                    </summary>
                                    <pre style={{
                                      marginTop: '8px',
                                      fontSize: '11px',
                                      lineHeight: 1.6,
                                      whiteSpace: 'pre-wrap',
                                      color: 'var(--ink)',
                                      maxHeight: '200px',
                                      overflowY: 'auto',
                                      padding: '8px',
                                      background: 'white',
                                      border: '1px solid var(--border)',
                                    }}>
                                      {call.transcript}
                                    </pre>
                                  </details>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>

      {/* Footer */}
      <footer style={{
        borderTop: '1px solid var(--border)',
        padding: '12px 32px',
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: '10px',
        color: 'var(--muted)',
        textTransform: 'uppercase',
        letterSpacing: '0.06em',
      }}>
        <span>Keegan's Auto Parts — Internal Tool</span>
        <span>Powered by Vapi + Supabase</span>
      </footer>
    </div>
  )
}
