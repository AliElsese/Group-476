import { isSupabaseConfigured, supabase } from '../lib/supabase';

const LOCAL_OSCARS_KEY = 'memories_oscars_v1';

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

function loadLocalOscars(groupCode) {
  const cleanGroup = (groupCode || '').trim().toUpperCase();
  try {
    const raw = localStorage.getItem(LOCAL_OSCARS_KEY);
    const all = raw ? JSON.parse(raw) : {};
    if (!all[cleanGroup]) {
      all[cleanGroup] = {
        ceremony: { group_code: cleanGroup, voting_open: true, host_pin: '10496' },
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
      ceremony: { group_code: cleanGroup, voting_open: true, host_pin: '10496' },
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
        ceremony: { group_code: '', voting_open: true, host_pin: '10496' },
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

      // Auto-seed the 7 Front-End awards on first visit for this group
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
        const defaultCeremony = {
          group_code: cleanGroup,
          voting_open: true,
          host_pin: '10496',
        };
        const { data: created } = await supabase
          .from('award_ceremony')
          .upsert(defaultCeremony)
          .select()
          .single();
        ceremony = created || defaultCeremony;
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

  async setAllRevealed(groupCode, isRevealed) {
    const cleanGroup = (groupCode || '').trim().toUpperCase();
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('award_categories')
        .update({ is_revealed: isRevealed })
        .eq('group_code', cleanGroup);
      if (error) throw error;
      return;
    }

    const state = loadLocalOscars(cleanGroup);
    state.categories = state.categories.map((c) => ({ ...c, is_revealed: isRevealed }));
    saveLocalOscars(cleanGroup, state);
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

  connectCeremonyRoom(groupCode, { onDbChange, onBroadcastEvent }) {
    const cleanGroup = (groupCode || '').trim().toUpperCase();
    if (!cleanGroup) {
      return { broadcast: () => {}, disconnect: () => {} };
    }

    if (isSupabaseConfigured && supabase) {
      const client = supabase;
      const channel = client
        .channel(`oscars-ceremony-${cleanGroup}`, {
          config: { broadcast: { self: false } },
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
        .subscribe();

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
