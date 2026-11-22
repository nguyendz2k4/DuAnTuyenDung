import { createBlankCvData } from "./defaultCvData";

const placeholder = createBlankCvData().data;
const SECTION_LABELS = {
    summary: "Tóm tắt", experience: "Kinh nghiệm", education: "Học vấn", projects: "Dự án",
    activities: "Hoạt động", skills: "Kỹ năng", certifications: "Chứng chỉ", awards: "Giải thưởng",
    hobbies: "Sở thích", references: "Người tham chiếu", languages: "Ngoại ngữ", personal: "Thông tin cá nhân",
};

export function sectionLabel(section) {
    return SECTION_LABELS[section] || section;
}

function hasValue(value, sample) {
    return typeof value === "string" && value.trim() !== "" && value.trim() !== sample;
}

function visible(cv, section) {
    return cv.settings?.visibleSections?.[section] !== false;
}

export function contactMetadata(cv) {
    const personal = cv.data.personal || {};
    const contactPresence = Object.fromEntries(["fullName", "email", "phone", "address", "linkedin"].map(field => (
        [field, hasValue(personal[field], placeholder.personal[field])]
    )));
    const referencesPresent = visible(cv, "references") && Boolean(cv.data.references?.some(reference => (
        ["name", "company", "role", "email", "phone"].some(field => hasValue(reference?.[field], placeholder.references[0][field]))
    )));
    return { contactPresence, referencesPresent };
}

const ANALYSIS_SECTIONS = ["experience", "education", "skills", "certifications", "projects", "activities", "awards", "interests", "languages"];

export function cvAnalysisContent(cv) {
    const { personal = {}, summary } = cv.data;
    const content = { personal: { title: hasValue(personal.title, placeholder.personal.title) ? personal.title : "" } };
    if (visible(cv, "summary") && hasValue(summary, placeholder.summary)) content.summary = summary;
    for (const section of ANALYSIS_SECTIONS) {
        const rows = cv.data[section];
        if (!visible(cv, section) || !Array.isArray(rows)) continue;
        content[section] = rows.filter(row => typeof row === "string" ? Boolean(row.trim()) : row && !isBlankRow(section, row));
    }
    return content;
}

export function reviewChecklist(cv) {
    const { personal = {}, summary, skills = [], ...data } = cv.data;
    const { contactPresence } = contactMetadata(cv);
    const hasEvidence = ["experience", "projects", "education", "activities"].some(section => (
        visible(cv, section) && data[section]?.some(row => hasValue(row?.description, placeholder[section]?.[0]?.description)
            || hasValue(row?.achievements, placeholder[section]?.[0]?.achievements)
            || (Array.isArray(row?.bullets) && row.bullets.some(bullet => hasValue(bullet, placeholder[section]?.[0]?.bullets?.[0]))))
    ));
    const hasSkills = visible(cv, "skills") && skills.some(row => (
        hasValue(row?.name) && !placeholder.skills.some(sample => sample.name === row.name.trim())
    ));
    return [
        { title: "Vị trí mục tiêu", done: hasValue(personal.title, placeholder.personal.title) },
        { title: "Email hoặc số điện thoại", done: contactPresence.email || contactPresence.phone },
        { title: "Tóm tắt bản thân", done: visible(cv, "summary") && hasValue(summary, placeholder.summary) },
        { title: "Mô tả kinh nghiệm, dự án hoặc học vấn", done: hasEvidence },
        { title: "Kỹ năng thực tế", done: hasSkills },
    ];
}

export function rewriteTargets(cv) {
    const targets = [];
    if (visible(cv, "summary") && hasValue(cv.data.summary, placeholder.summary)) {
        targets.push({ key: "summary", path: ["data", "summary"], label: "Tóm tắt bản thân", section: "summary", text: cv.data.summary });
    }
    for (const section of ["experience", "projects", "education", "activities"]) {
        if (!visible(cv, section)) continue;
        (cv.data[section] || []).forEach((row, index) => {
            if (!hasValue(row?.description, placeholder[section]?.[0]?.description)) return;
            const heading = row.role || row.name || row.degree || row.organization || index + 1;
            targets.push({
                key: `${section}-${index}`, path: ["data", section, index, "description"],
                label: `${sectionLabel(section)} · ${heading}`, section, text: row.description,
            });
        });
    }
    return targets;
}

export function findSelectionTarget(targets, selection) {
    if (!selection?.text || !selection.sourceText) return undefined;
    const matches = targets.filter(({ text }) => text === selection.sourceText.trimEnd()
        && text.indexOf(selection.text) !== -1 && text.indexOf(selection.text) === text.lastIndexOf(selection.text));
    return matches.length === 1 ? matches[0] : undefined;
}

const DRAFT_ROW_FIELDS = { experience: "role", projects: "name", education: "school" };

function isBlankRow(section, row) {
    return [...(placeholder[section] || []), {}].some(initial => Object.entries(row).every(([key, value]) => (
        key === "id" || typeof value === "boolean" || value === null || value === ""
        || JSON.stringify(value) === JSON.stringify(initial[key])
    )));
}

export function applyReviewChanges(document, changes) {
    const next = JSON.parse(JSON.stringify(document));
    for (const change of changes) {
        if (change.path) {
            const parent = change.path.slice(0, -1).reduce((value, key) => value[key], next);
            parent[change.path.at(-1)] = change.text;
            continue;
        }
        const { section, heading, text } = change;
        next.settings.visibleSections ??= {};
        next.settings.visibleSections[section] = true;
        if (section === "summary") {
            next.data.summary = text;
        } else {
            const id = globalThis.crypto?.randomUUID?.() || `${section}-${Date.now()}`;
            const row = { id, [DRAFT_ROW_FIELDS[section]]: heading, description: text };
            const existing = (next.data[section] || []).filter(item => !isBlankRow(section, item));
            next.data[section] = [...existing, row];
        }
    }
    next.updatedAt = new Date().toISOString();
    return next;
}
