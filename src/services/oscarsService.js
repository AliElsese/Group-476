import { isSupabaseConfigured, supabase } from '../lib/supabase';

const LOCAL_OSCARS_KEY = 'memories_oscars_v2';

export const DEFAULT_FRONTEND_AWARDS = [
  {
    emoji: '🐛',
    title: 'قاهر الـ Bugs',
    description: 'المنقذ اللي بتلجأله أول ما الكود يضرب قبل التسليم',
    sort_order: 1,
  },
  {
    emoji: '🎨',
    title: 'ملك / ملكة الـ UI',
    description: 'صاحب أحلى ذوق وتفاصيل ولمسة فنية في التصميم',
    sort_order: 2,
  },
  {
    emoji: '⚡',
    title: 'بطل الـ Deadline',
    description: 'الإبداع كله بيطلع قبل التسليم بـ 5 دقايق بس!',
    sort_order: 3,
  },
  {
    emoji: '😂',
    title: 'صاحب أحلى إفيه',
    description: 'اللي بيقلب القاعة ضحك مهما كان الشرح تقيل',
    sort_order: 4,
  },
  {
    emoji: '💡',
    title: 'الجندي المجهول',
    description: 'بيساعد الكل في صمت ومن غير دوشة',
    sort_order: 5,
  },
  {
    emoji: '☕',
    title: 'أهدى أعصاب في الجروب',
    description: 'رايق دايمًا حتى لو اللابتوب هنّج قبل العرض',
    sort_order: 6,
  },
  {
    emoji: '🚀',
    title: 'نجم التطور',
    description: 'أكتر حد مستواه فرق وتطور بشكل ملحوظ خلال الرحلة',
    sort_order: 7,
  },
];

function defaultCeremonyObj(cleanGroup) {
  return {
    group_code: cleanGroup,
    voting_open: true,
    host_pin: '10496',
    active_category_id: null,
    display_mode: 'race', // 'race' | 'suspense'
  };
}

function loadLocalOscars(groupCode) {
  const cleanGroup = (groupCode || '').trim().toUpperCase();
  try {
    const raw = localStorage.getItem(LOCAL_OSCARS_KEY);
    const all = raw ? JSON.parse(raw) : {};
    if (!all[cleanGroup]) {
      all[cleanGroup] = {
        ceremony: defaultCeremonyObj(cleanGroup),
        categories: DEFAULT_FRONTEND_AWARDS.map((a, idx) => ({
          ...a,
          id: `cat-${cleanGroup}-${idx + 1}`,
          group_code: cleanGroup,
          is_revealed: false,
          created_at: new Date().toISOString(),
        })),
        votes: [],
      };
      localStorage.setItem(LOCAL_OSCARS_KEY, JSON.stringify(all));
    }
    return all[cleanGroup];
  } catch {
    return {
      ceremony: defaultCeremonyObj(cleanGroup),
      categories: [],
      votes: [],
    };
  }
}

function saveLocalOscars(groupCode, state) {
  const cleanGroup = (groupCode || '').trim().toUpperCase();
  try {
    const raw = localStorage.getItem(LOCAL_OSCARS_KEY);
    const all = raw ? JSON.parse(raw) : {};
    all[cleanGroup] = state;
    localStorage.setItem(LOCAL_OSCARS_KEY, JSON.stringify(all));
  } catch (err) {
    console.warn('LocalStorage error:', err);
  }
}

export const oscarsService = {
  async fetchAll(groupCode) {
    const cleanGroup = (groupCode || '').trim().toUpperCase();
    if (!cleanGroup) {
      return {
        ceremony: defaultCeremonyObj(''),
        categories: [],
        votes: [],
      };
    }

    if (isSupabaseConfigured && supabase) {
      const [catsRes, votesRes, ceremonyRes] = await Promise.all([
        supabase
          .from('award_categories')
          .select('*')
          .eq('group_code', cleanGroup)
          .order('sort_order', { ascending: true }),
        supabase
          .from('award_votes')
          .select('*')
          .eq('group_code', cleanGroup),
        supabase
          .from('award_ceremony')
          .select('*')
          .eq('group_code', cleanGroup)
          .maybeSingle(),
      ]);

      if (catsRes.error) throw catsRes.error;
      if (votesRes.error) throw votesRes.error;
      if (ceremonyRes.error) throw ceremonyRes.error;

      let categories = catsRes.data || [];
      let ceremony = ceremonyRes.data;

      if (categories.length === 0) {
        const seedRows = DEFAULT_FRONTEND_AWARDS.map((a) => ({
          group_code: cleanGroup,
          title: a.title,
          emoji: a.emoji,
          description: a.description,
          sort_order: a.sort_order,
          is_revealed: false,
        }));
        const { data: inserted } = await supabase
          .from('award_categories')
          .insert(seedRows)
          .select();
        if (inserted) categories = inserted;
      }

      if (!ceremony) {
        const initial = defaultCeremonyObj(cleanGroup);
        const { data: created } = await supabase
          .from('award_ceremony')
          .upsert({ group_code: cleanGroup, voting_open: true, host_pin: '10496' })
          .select()
          .single();
        ceremony = { ...initial, ...(created || {}) };
      } else {
        ceremony = { ...defaultCeremonyObj(cleanGroup), ...ceremony };
      }

      return {
        ceremony,
        categories: categories.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
        votes: votesRes.data || [],
      };
    }

    return loadLocalOscars(cleanGroup);
  },

  async castVote({ groupCode, categoryId, nomineeStudentId, voterIdentifier }) {
    const cleanGroup = (groupCode || '').trim().toUpperCase();
    const record = {
      group_code: cleanGroup,
      category_id: categoryId,
      nominee_student_id: nomineeStudentId,
      voter_identifier: voterIdentifier,
    };

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('award_votes')
        .upsert(record, { onConflict: 'category_id,voter_identifier' })
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    const state = loadLocalOscars(cleanGroup);
    const idx = state.votes.findIndex(
      (v) => v.category_id === categoryId && v.voter_identifier === voterIdentifier
    );
    const saved = {
      id: idx >= 0 ? state.votes[idx].id : `vote-${Date.now()}`,
      created_at: new Date().toISOString(),
      ...record,
    };
    if (idx >= 0) state.votes[idx] = saved;
    else state.votes.push(saved);
    saveLocalOscars(cleanGroup, state);
    return saved;
  },

  async addCategory({ groupCode, title, emoji, description, sortOrder }) {
    const cleanGroup = (groupCode || '').trim().toUpperCase();
    const record = {
      group_code: cleanGroup,
      title: title.trim(),
      emoji: (emoji || '🏆').trim(),
      description: (description || '').trim(),
      is_revealed: false,
      sort_order: sortOrder ?? 99,
    };

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('award_categories')
        .insert(record)
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    const state = loadLocalOscars(cleanGroup);
    const created = {
      id: `cat-${Date.now()}`,
      created_at: new Date().toISOString(),
      ...record,
    };
    state.categories.push(created);
    saveLocalOscars(cleanGroup, state);
    return created;
  },

  async updateCategory(groupCode, categoryId, updates) {
    const cleanGroup = (groupCode || '').trim().toUpperCase();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('award_categories')
        .update(updates)
        .eq('id', categoryId)
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    const state = loadLocalOscars(cleanGroup);
    const idx = state.categories.findIndex((c) => c.id === categoryId);
    if (idx >= 0) {
      state.categories[idx] = { ...state.categories[idx], ...updates };
      saveLocalOscars(cleanGroup, state);
      return state.categories[idx];
    }
    return null;
  },

  async deleteCategory(groupCode, categoryId) {
    const cleanGroup = (groupCode || '').trim().toUpperCase();
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('award_categories')
        .delete()
        .eq('id', categoryId);
      if (error) throw error;
      return;
    }

    const state = loadLocalOscars(cleanGroup);
    state.categories = state.categories.filter((c) => c.id !== categoryId);
    state.votes = state.votes.filter((v) => v.category_id !== categoryId);
    saveLocalOscars(cleanGroup, state);
  },

  async updateCeremony(groupCode, updates) {
    const cleanGroup = (groupCode || '').trim().toUpperCase();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('award_ceremony')
        .upsert({
          group_code: cleanGroup,
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    const state = loadLocalOscars(cleanGroup);
    state.ceremony = { ...state.ceremony, ...updates };
    saveLocalOscars(cleanGroup, state);
    return state.ceremony;
  },

  /**
   * Connect to the Live Oscars Ceremony Room:
   * - Realtime Presence tracks everyone inside the ceremony room
   * - Postgres Changes sync active award, mode, votes, and revealed winners
   * - Broadcast sends synchronized 3..2..1 countdown & victory celebration!
   */
  connectCeremonyRoom(groupCode, { selfMember, voterIdentifier, onDbChange, onBroadcastEvent, onPresenceChange }) {
    const cleanGroup = (groupCode || '').trim().toUpperCase();
    if (!cleanGroup) {
      return { broadcast: () => {}, disconnect: () => {} };
    }

    const presenceKey = selfMember?.id || voterIdentifier || `guest-${Math.random().toString(36).slice(2, 8)}`;
    const selfPayload = {
      id: presenceKey,
      voterIdentifier: voterIdentifier || presenceKey,
      name: selfMember?.name || 'عضو في القاعة',
      photo:
        selfMember?.caricature_mode === 'ai'
          ? selfMember?.caricature_photo_url
          : selfMember?.original_photo_url || selfMember?.caricature_photo_url || '',
      joinedAt: new Date().toISOString(),
    };

    if (isSupabaseConfigured && supabase) {
      const client = supabase;
      const channel = client
        .channel(`oscars-ceremony-room-${cleanGroup}`, {
          config: {
            broadcast: { self: false },
            presence: { key: presenceKey },
          },
        })
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'award_categories', filter: `group_code=eq.${cleanGroup}` },
          () => onDbChange?.()
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'award_votes', filter: `group_code=eq.${cleanGroup}` },
          () => onDbChange?.()
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'award_ceremony', filter: `group_code=eq.${cleanGroup}` },
          () => onDbChange?.()
        )
        .on('broadcast', { event: 'oscar_event' }, ({ payload }) => {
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
        broadcast: (payload) => {
          channel.send({
            type: 'broadcast',
            event: 'oscar_event',
            payload,
          });
        },
        disconnect: () => client.removeChannel(channel),
      };
    }

    onPresenceChange?.([selfPayload]);
    const handler = (e) => {
      if (e.key === LOCAL_OSCARS_KEY) onDbChange?.();
    };
    window.addEventListener('storage', handler);
    return {
      broadcast: () => {},
      disconnect: () => window.removeEventListener('storage', handler),
    };
  },
};
