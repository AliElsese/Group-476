import { isSupabaseConfigured, supabase } from '../lib/supabase';

const LOCAL_JAR_KEY = 'memories_live_jar_notes_v1';

// Random vibrant glowing colors assigned automatically when a note enters the jar
export const JAR_GLOW_COLORS = [
  '#818CF8', // Indigo
  '#22D3EE', // Cyan
  '#FB7185', // Coral Rose
  '#FBBF24', // Warm Amber
  '#34D399', // Emerald Mint
  '#E879F9', // Fuchsia
];

export function pickRandomJarColor() {
  return JAR_GLOW_COLORS[Math.floor(Math.random() * JAR_GLOW_COLORS.length)];
}

function loadLocalJar() {
  try {
    const raw = localStorage.getItem(LOCAL_JAR_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalJar(list) {
  try {
    localStorage.setItem(LOCAL_JAR_KEY, JSON.stringify(list));
  } catch (err) {
    console.warn('LocalStorage error:', err);
  }
}

export const jarService = {
  async listByGroup(groupCode) {
    const cleanGroup = (groupCode || '').trim().toUpperCase();
    if (!cleanGroup) return [];

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('jar_notes')
        .select('*')
        .eq('group_code', cleanGroup)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    }

    return loadLocalJar().filter((n) => n.group_code === cleanGroup);
  },

  async dropNote({ groupCode, authorName, isAnonymous, message }) {
    const cleanGroup = (groupCode || '').trim().toUpperCase();
    const jarColor = pickRandomJarColor();
    const record = {
      group_code: cleanGroup,
      author_name: isAnonymous ? 'مجهول' : (authorName || '').trim() || 'عضو من الجروب',
      is_anonymous: Boolean(isAnonymous),
      message: message.trim(),
      jar_color: jarColor,
      is_drawn: false,
      drawn_at: null,
      drawn_by: '',
      reactions: { heart: 0, laugh: 0, fire: 0 },
    };

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('jar_notes')
        .insert(record)
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    const list = loadLocalJar();
    const created = {
      id: `jar-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      created_at: new Date().toISOString(),
      ...record,
    };
    list.unshift(created);
    saveLocalJar(list);
    return created;
  },

  /**
   * Draw one random undrawn note and mark it `is_drawn = true` so it can NEVER be drawn again.
   */
  async drawRandomNote({ groupCode, drawnBy }) {
    const cleanGroup = (groupCode || '').trim().toUpperCase();
    const all = await this.listByGroup(cleanGroup);
    const undrawn = all.filter((n) => !n.is_drawn);

    if (undrawn.length === 0) return null;

    const chosen = undrawn[Math.floor(Math.random() * undrawn.length)];
    const nowIso = new Date().toISOString();
    const drawerName = (drawnBy || '').trim() || 'عضو من الجروب';

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('jar_notes')
        .update({
          is_drawn: true,
          drawn_at: nowIso,
          drawn_by: drawerName,
        })
        .eq('id', chosen.id)
        .eq('is_drawn', false)
        .select()
        .maybeSingle();

      if (error) throw error;
      return data || { ...chosen, is_drawn: true, drawn_at: nowIso, drawn_by: drawerName };
    }

    const list = loadLocalJar();
    const idx = list.findIndex((n) => n.id === chosen.id);
    if (idx >= 0) {
      list[idx] = { ...list[idx], is_drawn: true, drawn_at: nowIso, drawn_by: drawerName };
      saveLocalJar(list);
      return list[idx];
    }
    return null;
  },

  async addReaction({ noteId, reactionKey }) {
    if (!noteId || !['heart', 'laugh', 'fire'].includes(reactionKey)) return null;

    if (isSupabaseConfigured && supabase) {
      const { data: current, error: fetchErr } = await supabase
        .from('jar_notes')
        .select('reactions')
        .eq('id', noteId)
        .single();
      if (fetchErr) throw fetchErr;

      const prev = current?.reactions || { heart: 0, laugh: 0, fire: 0 };
      const updated = {
        heart: Number(prev.heart || 0),
        laugh: Number(prev.laugh || 0),
        fire: Number(prev.fire || 0),
      };
      updated[reactionKey] += 1;

      const { data, error } = await supabase
        .from('jar_notes')
        .update({ reactions: updated })
        .eq('id', noteId)
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    const list = loadLocalJar();
    const idx = list.findIndex((n) => n.id === noteId);
    if (idx >= 0) {
      const prev = list[idx].reactions || { heart: 0, laugh: 0, fire: 0 };
      const updated = {
        heart: Number(prev.heart || 0),
        laugh: Number(prev.laugh || 0),
        fire: Number(prev.fire || 0),
      };
      updated[reactionKey] += 1;
      list[idx] = { ...list[idx], reactions: updated };
      saveLocalJar(list);
      return list[idx];
    }
    return null;
  },

  /**
   * Connect to the Live Jar Room:
   * - Postgres changes keep all notes & reaction counts synced
   * - Realtime Broadcast sends instant animations (drop, draw, floating reaction) to everyone in the room
   * - Realtime Presence tracks everyone currently online in the room!
   */
  connectLiveRoom(groupCode, { selfMember, onDbChange, onBroadcastEvent, onPresenceChange }) {
    const cleanGroup = (groupCode || '').trim().toUpperCase();
    if (!cleanGroup) {
      return {
        broadcast: () => {},
        disconnect: () => {},
      };
    }

    const presenceKey =
      selfMember?.id || `guest-${Math.random().toString(36).slice(2, 8)}`;

    const selfPayload = {
      id: presenceKey,
      name: selfMember?.name || 'زائر في الأوضة',
      photo:
        selfMember?.caricature_mode === 'ai'
          ? selfMember?.caricature_photo_url
          : selfMember?.original_photo_url || selfMember?.caricature_photo_url || '',
      joinedAt: new Date().toISOString(),
    };

    if (isSupabaseConfigured && supabase) {
      const client = supabase;
      const channel = client
        .channel(`live-jar-room-${cleanGroup}`, {
          config: {
            broadcast: { self: false },
            presence: { key: presenceKey },
          },
        })
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'jar_notes',
            filter: `group_code=eq.${cleanGroup}`,
          },
          () => onDbChange?.()
        )
        .on('broadcast', { event: 'jar_event' }, ({ payload }) => {
          if (payload) onBroadcastEvent?.(payload);
        })
        .on('presence', { event: 'sync' }, () => {
          const state = channel.presenceState();
          const uniqueMap = new Map();
          Object.values(state).forEach((presences) => {
            if (Array.isArray(presences) && presences.length > 0) {
              const latest = presences[presences.length - 1];
              if (latest?.id) uniqueMap.set(latest.id, latest);
            }
          });
          onPresenceChange?.(Array.from(uniqueMap.values()));
        })
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            await channel.track(selfPayload);
          }
        });

      return {
        presenceId: presenceKey,
        broadcast: (payload) => {
          channel.send({
            type: 'broadcast',
            event: 'jar_event',
            payload,
          });
        },
        disconnect: () => {
          client.removeChannel(channel);
        },
      };
    }

    onPresenceChange?.([selfPayload]);
    const handler = (e) => {
      if (e.key === LOCAL_JAR_KEY) onDbChange?.();
    };
    window.addEventListener('storage', handler);
    return {
      presenceId: presenceKey,
      broadcast: () => {},
      disconnect: () => window.removeEventListener('storage', handler),
    };
  },
};
