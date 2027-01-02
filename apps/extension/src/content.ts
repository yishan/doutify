// Bundle both listeners together so minified names cannot collide in Chrome's shared content-script scope.
import './injector';

interface FormDataPayload {
    title: string;
    uid: string;
    artists: string[];
    releaseDate: string;
    label: string;
    trackList: string;
    spotifyUrl: string;
    type: string;
}

const albumTypes: Record<string, string> = {
    album: '专辑', single: '单曲', ep: 'EP', compilation: '选集'
};

async function fillForm(data: FormDataPayload) {
    const fields: [string, string, string][] = [
        ['Title', '#p_title, input[name="p_title"], input[name="title"]', data.title],
        ['UPC', '#uid, input[name="uid"], #p_uid, input[name="p_uid"]', data.uid],
        ['Date', '.datepicker.input_basic.hasDatepicker', data.releaseDate],
        ['Label', '#p_50', data.label],
        ['Tracks', '#p_52_other, textarea[name="p_52_other"]', data.trackList],
        ['Link', '#p_152_other, textarea[name="p_152_other"]', data.spotifyUrl],
        ['Type', '#p_57, input[name="p_57"]', data.type ? albumTypes[data.type.toLowerCase()] || '专辑' : ''],
        ['Format', '#p_49, input[name="p_49"]', '数字(Digital)']
    ];
    data.artists.forEach((name, i) => fields.push(['Artist ' + (i + 1), '#p_48_' + i, name]));

    const pending = new Set(fields.filter(([, , value]) => value));
    let requestedRow = '';
    for (let attempt = 0; attempt <= 20; attempt++) {
        for (const field of pending) {
            const [name, selector, value] = field;
            const input = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector);
            if (!input) {
                if (!selector.startsWith('#p_48_')) continue;
                // Request each additional row once, then wait for Douban to insert it.
                if (selector !== '#p_48_0' && requestedRow !== selector && attempt < 20) {
                    const group = document.querySelector('.item.musicians');
                    const add = group?.querySelector<HTMLElement>('.add-btn, .btn-add')
                        ?? Array.from(group?.querySelectorAll<HTMLElement>('*') ?? [])
                            .find(el => el.textContent?.trim() === '添加');
                    if (add) {
                        requestedRow = selector;
                        add.click();
                    }
                }
                break;
            }
            if (input.disabled) continue;
            if (input.type === 'radio') {
                const radio = Array.from(document.querySelectorAll<HTMLInputElement>(selector))
                    .find(el => el.value === value);
                if (!radio?.checked) radio?.click();
                if (!radio?.checked) continue;
            } else {
                input.value = value;
                input.dispatchEvent(new Event('input', { bubbles: true }));
                if (input.value !== value) continue;
                const label = input.previousElementSibling;
                if ((name === 'Type' || name === 'Format') && label?.tagName === 'LABEL') {
                    label.textContent = value;
                }
            }
            pending.delete(field);
        }
        if (!pending.size) return { status: 'success' };
        if (attempt < 20) await new Promise(resolve => setTimeout(resolve, 500));
    }
    return { status: 'partial', missing: Array.from(pending, ([name]) => name) };
}

let filling = false;
chrome.runtime.onMessage.addListener((request, _sender, respond) => {
    if (request?.type !== 'FILL_FORM') return;
    if (filling || !request.payload?.title || location.pathname !== '/new_subject') {
        respond({ status: 'error' });
        return;
    }
    filling = true;
    fillForm(request.payload)
        .then(respond, () => respond({ status: 'error' }))
        .finally(() => { filling = false; });
    return true;
});
