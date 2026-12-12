// Members Gate modal window: Solana wallet connect (Phantom + Wallet Standard),
// read-only SPL token balance status, "Coin Coming Soon" state when TOKEN_MINT
// is empty, and preview of all 9 Members skills.
import { button, el, icon } from './dom.js';
import { createWindow } from './windows.js';
import { MEMBER_SKILLS } from './skills.js';

const fmt = new Intl.NumberFormat('en-US');

function shortAddress(addr) {
  if (!addr || addr.length < 12) return addr || '';
  return `${addr.slice(0, 5)}…${addr.slice(-4)}`;
}

export function createMembersPanel(root, { membership, audio, onNotify, onOpen, onClose }) {
  let requestedReason = '';

  const win = createWindow(root, 'members', 'Scaper Membership', {
    onOpen() {
      render();
      onOpen?.();
    },
    onClose() {
      requestedReason = '';
      onClose?.();
    },
  });

  const statusBadge = el('span', 'badge members-badge', win.extra, 'Locked');
  const body = el('div', 'members-body', win.body);

  function render() {
    if (!win.isOpen) return;
    const st = membership.getState();
    statusBadge.textContent = st.isMember ? 'Member ★' : st.status === 'coming_soon' ? 'Coming Soon' : 'Locked';
    statusBadge.classList.toggle('active', st.isMember);
    body.innerHTML = '';

    if (requestedReason && !st.isMember) {
      const reqNote = el('div', 'members-reason', body);
      el('strong', '', reqNote, `${requestedReason} is Members-only`);
      el('small', '', reqNote, 'Free players have full access to the first 15 skills. Unlock the 9 Members skills below.');
    }

    // ---- Status banner
    const hero = el('div', `members-hero ${st.status}`, body);
    const heroHead = el('div', 'members-hero-head', hero);
    icon('star', heroHead, 'm-hero-star');
    const heroText = el('div', '', heroHead);
    if (st.status === 'coming_soon') {
      el('h3', '', heroText, 'Members Coin Coming Soon');
      el('p', '', heroText, 'The Scaper SPL token mint is not live yet. All 9 Members skills and Members zones stay locked until launch.');
    } else if (st.isMember) {
      el('h3', '', heroText, 'Membership Active');
      el('p', '', heroText, st.message);
    } else if (st.status === 'insufficient') {
      el('h3', '', heroText, 'Hold Token to Unlock');
      el('p', '', heroText, st.message);
    } else if (st.status === 'error') {
      el('h3', '', heroText, 'Balance Check Unavailable');
      el('p', '', heroText, st.message);
    } else {
      el('h3', '', heroText, 'Unlock All 9 Members Skills');
      el('p', '', heroText, `Connect a Solana wallet holding at least ${fmt.format(st.minHold)} tokens to unlock Members skills and zones.`);
    }

    // ---- Wallet controls
    const walletBox = el('div', 'members-wallet', body);
    const walletTop = el('div', 'members-wallet-row', walletBox);
    const walletMeta = el('div', 'members-wallet-meta', walletTop);
    if (st.wallet) {
      el('strong', '', walletMeta, `${st.walletName || 'Solana Wallet'} · ${shortAddress(st.wallet)}`);
      const balLine = st.status === 'coming_soon'
        ? 'Connected (coin mint pending — read-only check will activate at launch)'
        : `Balance: ${fmt.format(st.balance)} / ${fmt.format(st.minHold)} required`;
      el('small', '', walletMeta, st.checking ? 'Checking balance via Solana RPC…' : balLine);
    } else {
      el('strong', '', walletMeta, 'Solana Wallet (Read-Only)');
      el('small', '', walletMeta, st.wallets.length
        ? `Detected: ${st.wallets.map((w) => w.name).join(', ')}`
        : 'Supports Phantom and Wallet Standard Solana wallets');
    }

    const actions = el('div', 'members-wallet-actions', walletBox);
    if (!st.wallet) {
      const connectBtn = button('cta primary members-connect', actions, '', async () => {
        audio?.play('click');
        const res = await membership.connect();
        if (!res.ok) onNotify?.(res.reason, 'warn');
        else onNotify?.(`Connected ${shortAddress(res.wallet)}.`, 'good');
        render();
      });
      connectBtn.dataset.testid = 'connect-wallet-btn';
      icon('wallet', connectBtn, 'icon');
      el('span', '', connectBtn, st.checking ? 'Checking…' : 'Connect Wallet');

      if (st.wallets.length > 1) {
        const altRow = el('div', 'members-wallet-alts', walletBox);
        for (const w of st.wallets) {
          button('action sm', altRow, `Connect ${w.name}`, async () => {
            const res = await membership.connect(w.id);
            if (!res.ok) onNotify?.(res.reason, 'warn');
            render();
          });
        }
      }
    } else {
      const recheckBtn = button('action primary', actions, st.checking ? 'Checking…' : 'Recheck Balance', async () => {
        audio?.play('click');
        await membership.refresh();
        render();
      });
      recheckBtn.disabled = st.checking;
      recheckBtn.dataset.testid = 'recheck-wallet-btn';

      const discBtn = button('action', actions, 'Disconnect', async () => {
        audio?.play('click');
        await membership.disconnect();
        onNotify?.('Solana wallet disconnected.', 'info');
        render();
      });
      discBtn.dataset.testid = 'disconnect-wallet-btn';
    }

    const safety = el('p', 'members-safety', walletBox,
      'Read-only balance check via Solana RPC getTokenAccountsByOwner. Scaper never requests any transaction or signature that moves funds.');
    safety.dataset.testid = 'members-readonly-note';

    // ---- 9 Members Skills Grid
    el('h4', 'members-sec', body, `9 Members Skills (${st.isMember ? 'Unlocked' : 'Locked'})`);
    const grid = el('div', 'members-skills-grid', body);
    for (const s of MEMBER_SKILLS) {
      const card = el('div', `m-skill-card${st.isMember ? ' unlocked' : ' locked'}`, grid);
      icon(s.id, card, 'm-skill-ico');
      const info = el('div', 'm-skill-info', card);
      const line = el('div', 'm-skill-head', info);
      el('strong', '', line, s.name);
      icon(st.isMember ? 'star' : 'lock', line, st.isMember ? 'm-card-star' : 'm-card-lock');
      el('small', '', info, s.desc.replace(/^Members:\s*/i, ''));
    }
  }

  membership.onChange(render);

  function open(reason = '') {
    requestedReason = reason || '';
    win.open();
    render();
  }

  return {
    open,
    close: win.close,
    get isOpen() { return win.isOpen; },
  };
}
