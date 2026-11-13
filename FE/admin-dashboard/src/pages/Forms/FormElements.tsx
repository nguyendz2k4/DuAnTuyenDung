import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  FiAlertCircle,
  FiAward,
  FiBookOpen,
  FiBriefcase,
  FiCheckCircle,
  FiClock,
  FiDollarSign,
  FiFileText,
  FiGift,
  FiImage,
  FiMapPin,
  FiPlus,
  FiSend,
  FiStar,
  FiTag,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { useAuth } from "../../context/AuthContext";
import jobService from "../../services/jobService";

// =============================================
// Constants & Helpers (ported from job-finder)
// =============================================

const PROVINCES = [
  "Hà Nội", "Hồ Chí Minh", "Đà Nẵng", "Hải Phòng", "Cần Thơ", "Huế",
  "An Giang", "Bắc Ninh", "Cà Mau", "Cao Bằng", "Đắk Lắk", "Điện Biên",
  "Đồng Nai", "Đồng Tháp", "Gia Lai", "Hà Tĩnh", "Hưng Yên", "Khánh Hòa",
  "Lai Châu", "Lâm Đồng", "Lạng Sơn", "Lào Cai", "Nghệ An", "Ninh Bình",
  "Phú Thọ", "Quảng Ngãi", "Quảng Ninh", "Quảng Trị", "Sơn La", "Tây Ninh",
  "Thái Nguyên", "Thanh Hóa", "Tuyên Quang", "Vĩnh Long",
];

const LEVEL_OPTIONS = [
  "Intern", "Fresher", "Junior", "Middle", "Senior", "Lead",
  "Thực tập sinh",
  "Nhân viên",
  "Trưởng nhóm",
  "Trưởng/Phó phòng",
  "Quản lý / Giám sát",
  "Giám đốc",
];

const EXPERIENCE_OPTIONS = [
  "Không yêu cầu kinh nghiệm",
  "Dưới 1 năm",
  "1 năm",
  "2 năm",
  "3 năm",
  "4 năm",
  "5 năm",
  "Trên 5 năm",
];

const EDUCATION_OPTIONS = [
  "Không yêu cầu",
  "Trung học phổ thông",
  "Trung cấp",
  "Cao đẳng",
  "Đại học",
  "Sau đại học",
];

const WORK_FORM_OPTIONS = [
  "Toàn thời gian",
  "Bán thời gian",
  "Thực tập",
  "Thời vụ",
  "Freelance / Theo dự án",
];

const JOB_TYPE_OPTIONS = [
  "Tại văn phòng",
  "Làm từ xa (Online)",
  "Kết hợp (Hybrid)",
];

const TAG_SUGGESTIONS = [
  "Công nghệ thông tin", "Lập trình Frontend", "Lập trình Backend", "Fullstack", "Mobile App",
  "Kiểm thử phần mềm (QA/QC)", "DevOps", "Phân tích dữ liệu", "AI / Machine Learning", "An ninh mạng",
  "Thiết kế UI/UX", "Thiết kế đồ hoạ", "Marketing", "Digital Marketing", "Content / SEO",
  "Kinh doanh / Bán hàng", "Chăm sóc khách hàng", "Kế toán", "Kiểm toán", "Tài chính / Ngân hàng",
  "Nhân sự", "Hành chính / Văn phòng", "Luật / Pháp lý", "Logistics / Chuỗi cung ứng", "Xuất nhập khẩu",
  "Sản xuất / Vận hành", "Cơ khí", "Điện / Điện tử", "Xây dựng", "Kiến trúc",
  "Giáo dục / Đào tạo", "Y tế / Dược", "Nhà hàng / Khách sạn", "Du lịch", "Truyền thông / Báo chí",
  "Biên phiên dịch", "Bất động sản", "Bảo hiểm", "Quản lý dự án", "Thực tập sinh",
];

const LIST_LIMITS = { maxItems: 30, maxItemLength: 500, maxTags: 10, maxTagLength: 50 };

const jobList = (value: string | string[]): string[] =>
  (Array.isArray(value) ? value : String(value || "").split(/\r?\n|\r/))
    .map((item) =>
      String(item)
        .trim()
        .replace(/^(?:[-*•+–·]\s*|\d+[.)]\s+)/, "")
        .trim()
    )
    .filter(Boolean);

const todayInVietnam = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

// =============================================
// Sub-components: ListEditor & TagInput
// =============================================

interface ListEditorProps {
  id: string;
  items: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  maxItems?: number;
  invalid?: boolean;
}

function ListEditor({
  id,
  items,
  onChange,
  placeholder,
  maxItems = LIST_LIMITS.maxItems,
  invalid,
}: ListEditorProps) {
  const labelMap: Record<string, string> = {
    description: "Mô tả công việc",
    requirements: "Yêu cầu ứng viên",
    benefits: "Quyền lợi ứng viên",
    locations: "Địa điểm làm việc",
    workingTime: "Thời gian làm việc",
  };
  const label = labelMap[id] || "Nội dung";
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const rows = items.length ? items : [""];

  const focusRow = (index: number) =>
    requestAnimationFrame(() => inputsRef.current[index]?.focus());

  const update = (next: string[]) => onChange(next.length ? next : [""]);

  const setRow = (index: number, value: string) =>
    update(rows.map((row, i) => (i === index ? value : row)));

  const addRow = (afterIndex = rows.length - 1) => {
    if (rows.length >= maxItems) return;
    const next = [...rows];
    next.splice(afterIndex + 1, 0, "");
    update(next);
    focusRow(afterIndex + 1);
  };

  const removeRow = (index: number) => {
    update(rows.filter((_, i) => i !== index));
    focusRow(Math.max(0, index - 1));
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (rows[index].trim()) addRow(index);
    } else if (event.key === "Backspace" && !rows[index] && rows.length > 1) {
      event.preventDefault();
      removeRow(index);
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>, index: number) => {
    const text = event.clipboardData.getData("text");
    if (!text.includes("\n")) return;
    event.preventDefault();
    const pasted = jobList(text);
    const next = [...rows];
    next.splice(index, rows[index].trim() ? 0 : 1, ...pasted);
    update(next.slice(0, maxItems));
  };

  return (
    <div id={id} className="space-y-2">
      <ol className="space-y-2">
        {rows.map((row, index) => (
          <li key={index} className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
            <input
              ref={(el) => {
                inputsRef.current[index] = el;
              }}
              value={row}
              maxLength={LIST_LIMITS.maxItemLength}
              placeholder={index === 0 ? placeholder : "Nhập ý tiếp theo..."}
              aria-label={`${label} - ý ${index + 1}`}
              aria-invalid={invalid && index === 0 && !row.trim() ? "true" : undefined}
              onChange={(e) => setRow(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              onPaste={(e) => handlePaste(e, index)}
              className={`flex-1 rounded-xl border px-3.5 py-2.5 text-sm bg-white dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                invalid && index === 0 && !row.trim()
                  ? "border-red-400"
                  : "border-gray-300 dark:border-gray-700"
              }`}
            />
            {rows.length > 1 && (
              <button
                type="button"
                onClick={() => removeRow(index)}
                aria-label={`Xoá ${label.toLowerCase()} - ý ${index + 1}`}
                className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition"
              >
                <FiX aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => addRow()}
          disabled={rows.length >= maxItems}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 hover:text-emerald-700 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 transition disabled:opacity-50"
        >
          <FiPlus aria-hidden="true" /> Thêm ý
        </button>
        <span className="text-xs text-gray-400">
          Enter để thêm ý mới · dán nhiều dòng sẽ tự tách · tối đa {maxItems} ý
        </span>
      </div>
    </div>
  );
}

interface TagInputProps {
  id: string;
  tags: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  suggestions?: string[];
  maxTags?: number;
  maxLength?: number;
  invalid?: boolean;
}

function TagInput({
  id,
  tags,
  onChange,
  placeholder,
  suggestions = [],
  maxTags = LIST_LIMITS.maxTags,
  maxLength = LIST_LIMITS.maxTagLength,
  invalid,
}: TagInputProps) {
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);
  const listId = useId();

  const addTags = (rawValues: string[]) => {
    const next = [...tags];
    rawValues.forEach((raw) => {
      const value = raw.replace(/^#/, "").trim().slice(0, maxLength);
      if (
        value &&
        next.length < maxTags &&
        !next.some((t) => t.toLowerCase() === value.toLowerCase())
      ) {
        next.push(value);
      }
    });
    if (next.length !== tags.length) onChange(next);
    setDraft("");
  };

  const addTag = (raw: string) => addTags([raw]);
  const removeTag = (value: string) => onChange(tags.filter((t) => t !== value));

  const filtered = useMemo(() => {
    const q = draft.trim().toLowerCase();
    return suggestions
      .filter((s) => !tags.some((t) => t.toLowerCase() === s.toLowerCase()))
      .filter((s) => !q || s.toLowerCase().includes(q))
      .slice(0, 8);
  }, [draft, suggestions, tags]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTag(draft);
    } else if (event.key === "Backspace" && !draft && tags.length) {
      removeTag(tags[tags.length - 1]);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  const full = tags.length >= maxTags;

  return (
    <div className="relative">
      <div
        className={`flex flex-wrap items-center gap-1.5 rounded-xl border bg-white dark:bg-gray-800 px-3 py-2 min-h-[44px] focus-within:ring-2 focus-within:ring-emerald-500 ${
          invalid ? "border-red-400" : "border-gray-300 dark:border-gray-700"
        }`}
      >
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 text-xs font-medium"
          >
            {tag}
            <button
              type="button"
              onClick={() => removeTag(tag)}
              aria-label={`Xoá ${tag}`}
              className="hover:text-red-600"
            >
              <FiX aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          disabled={full}
          maxLength={maxLength}
          placeholder={full ? `Đã đủ ${maxTags} mục` : placeholder}
          role="combobox"
          aria-expanded={open && filtered.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          className="flex-1 min-w-[160px] bg-transparent text-sm text-gray-800 dark:text-white focus:outline-none"
          onChange={(e) => {
            const value = e.target.value;
            if (value.includes(",")) {
              const parts = value.split(",");
              const last = parts.pop() || "";
              addTags(parts);
              setDraft(last);
            } else {
              setDraft(value);
            }
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            setOpen(false);
            if (draft.trim()) addTag(draft);
          }}
        />
        <span className="text-xs text-gray-400 ml-auto">
          {tags.length}/{maxTags}
        </span>
      </div>

      {open && !full && filtered.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 w-full max-h-48 overflow-auto rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-lg py-1"
        >
          {filtered.map((s) => (
            <li key={s} role="option" aria-selected="false">
              <button
                type="button"
                className="w-full text-left px-3.5 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-emerald-50 dark:hover:bg-gray-700"
                onMouseDown={(e) => {
                  e.preventDefault();
                  addTag(s);
                }}
              >
                {s}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// =============================================
// Main Form Component
// =============================================

type Category = { category_id: number; name: string };

interface JobFormState {
  employerId: string;
  title: string;
  categoryId: string;
  tags: string[];
  relatedCategoryIds: number[];
  negotiable: boolean;
  salaryMin: string;
  salaryMax: string;
  level: string;
  experience: string;
  education: string;
  quantity: string;
  workForm: string;
  jobType: string;
  description: string[];
  requirements: string[];
  requiredKnowledge: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  benefits: string[];
  extraBenefits: string[];
  province: string;
  locations: string[];
  workingTime: string[];
  deadline: string;
}

const initialForm: JobFormState = {
  employerId: "",
  title: "",
  categoryId: "",
  tags: [],
  relatedCategoryIds: [],
  negotiable: false,
  salaryMin: "",
  salaryMax: "",
  level: "",
  experience: "",
  education: "",
  quantity: "1",
  workForm: "",
  jobType: "",
  description: [""],
  requirements: [""],
  requiredKnowledge: [],
  requiredSkills: [],
  preferredSkills: [],
  benefits: [""],
  extraBenefits: [],
  province: "",
  locations: [""],
  workingTime: [""],
  deadline: "",
};

const SECTIONS = [
  { id: "sec-basic", label: "Thông tin cơ bản", icon: FiBriefcase },
  { id: "sec-general", label: "Thông tin chung", icon: FiAward },
  { id: "sec-description", label: "Mô tả công việc", icon: FiFileText },
  { id: "sec-requirements", label: "Yêu cầu ứng viên", icon: FiCheckCircle },
  { id: "sec-benefits", label: "Quyền lợi", icon: FiGift },
  { id: "sec-location", label: "Địa điểm & thời gian", icon: FiMapPin },
];

const FIELD_SECTION: Record<string, string> = {
  employerId: "sec-basic",
  title: "sec-basic",
  categoryId: "sec-basic",
  tags: "sec-basic",
  salary: "sec-basic",
  level: "sec-general",
  experience: "sec-general",
  education: "sec-general",
  quantity: "sec-general",
  workForm: "sec-general",
  jobType: "sec-general",
  description: "sec-description",
  requirements: "sec-requirements",
  requiredSkills: "sec-requirements",
  benefits: "sec-benefits",
  province: "sec-location",
  locations: "sec-location",
  deadline: "sec-location",
};

const clean = (list: string[]) => list.flatMap(jobList);

const buildSalary = ({
  negotiable,
  salaryMin,
  salaryMax,
}: Pick<JobFormState, "negotiable" | "salaryMin" | "salaryMax">) => {
  if (negotiable) return "Thỏa thuận";
  if (salaryMin && salaryMax) return `${salaryMin} - ${salaryMax} triệu`;
  if (salaryMin) return `Từ ${salaryMin} triệu`;
  if (salaryMax) return `Đến ${salaryMax} triệu`;
  return "";
};

const validate = (form: JobFormState): Record<string, string> => {
  const errors: Record<string, string> = {};
  if (!form.title.trim()) errors.title = "Nhập tiêu đề công việc.";
  if (!form.categoryId) errors.categoryId = "Chọn ngành nghề.";
  if (!form.tags.length) errors.tags = "Gắn ít nhất 1 tag nhóm việc / nghề liên quan.";
  if (
    form.tags.length > LIST_LIMITS.maxTags ||
    form.tags.some((tag) => tag.length > LIST_LIMITS.maxTagLength)
  ) {
    errors.tags = "Tag vượt quá giới hạn cho phép.";
  }

  const min = Number(form.salaryMin);
  const max = Number(form.salaryMax);
  if (!form.negotiable && !form.salaryMin && !form.salaryMax) {
    errors.salary = "Nhập mức lương hoặc chọn Thỏa thuận.";
  } else if (!form.negotiable && form.salaryMin && form.salaryMax && min > max) {
    errors.salary = "Lương tối thiểu phải nhỏ hơn hoặc bằng lương tối đa.";
  }
  if (
    !form.negotiable &&
    ((form.salaryMin && (!Number.isFinite(min) || min < 0)) ||
      (form.salaryMax && (!Number.isFinite(max) || max < 0)))
  ) {
    errors.salary = "Mức lương phải là số không âm.";
  }

  (["level", "experience", "education", "workForm", "jobType"] as const).forEach((key) => {
    if (!form[key]) errors[key] = "Vui lòng chọn.";
  });
  if (
    !Number.isInteger(Number(form.quantity)) ||
    Number(form.quantity) < 1 ||
    Number(form.quantity) > 100000
  ) {
    errors.quantity = "Nhập số lượng nguyên từ 1 đến 100000.";
  }

  if (!clean(form.description).length) errors.description = "Thêm ít nhất 1 ý mô tả công việc.";
  if (!clean(form.requirements).length) errors.requirements = "Thêm ít nhất 1 yêu cầu ứng viên.";
  if (!form.requiredSkills.length) {
    errors.requiredSkills = "Thêm ít nhất 1 kỹ năng bắt buộc để ghép việc làm chính xác.";
  }
  if (!clean(form.benefits).length) errors.benefits = "Thêm ít nhất 1 quyền lợi.";

  if (!form.province) errors.province = "Chọn khu vực làm việc.";
  if (!clean(form.locations).length) errors.locations = "Nhập ít nhất 1 địa chỉ làm việc.";
  if (!form.deadline) errors.deadline = "Chọn hạn ứng tuyển.";
  else if (form.deadline < todayInVietnam()) {
    errors.deadline = "Hạn ứng tuyển không được ở trong quá khứ.";
  }
  return errors;
};

export default function JobPostForm() {
  const { user } = useAuth();
  const isAdmin = user?.role?.toLowerCase() === "admin";

  const [form, setForm] = useState<JobFormState>(initialForm);
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ error: boolean; text: string } | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);
  const submitRef = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const categoryResult = await jobService.getCategories();
      const rawItems = categoryResult.data?.data ?? categoryResult.data ?? [];
      const items: Category[] = Array.isArray(rawItems)
        ? rawItems.map((item: { category_id?: number; categoryId?: number; id?: number; name: string }) => ({
            category_id: item.category_id ?? item.categoryId ?? item.id ?? 0,
            name: item.name,
          }))
        : [];
      setCategories(items);
      if (!items.length) throw new Error("Empty categories");
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setField = <K extends keyof JobFormState>(key: K) => (value: JobFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    const keyStr = String(key);
    if (errors[keyStr] || keyStr.startsWith("salary") || keyStr === "negotiable") {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[keyStr];
        if (keyStr.startsWith("salary") || keyStr === "negotiable") {
          delete next.salary;
        }
        return next;
      });
    }
  };

  const reset = () => {
    setForm(initialForm);
    setErrors({});
    setFeatured(false);
    setFile(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const minDeadline = todayInVietnam();

  const categoryName = categories.find(
    (c) => String(c.category_id) === String(form.categoryId)
  )?.name;

  const tagSuggestions = useMemo(
    () =>
      categoryName
        ? [categoryName, ...TAG_SUGGESTIONS.filter((t) => t !== categoryName)]
        : TAG_SUGGESTIONS,
    [categoryName]
  );

  // Mức độ hoàn thiện theo từng khối
  const liveErrors = useMemo(() => validate(form), [form]);
  const sectionDone = useMemo(() => {
    return SECTIONS.reduce<Record<string, boolean>>((acc, s) => {
      acc[s.id] = !Object.keys(liveErrors).some((field) => FIELD_SECTION[field] === s.id);
      return acc;
    }, {});
  }, [liveErrors]);
  const doneCount = Object.values(sectionDone).filter(Boolean).length;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitRef.current || loading || loadError) return;
    setNotice(null);

    const found = validate(form);
    setErrors(found);
    const firstField = Object.keys(found)[0];
    if (firstField) {
      setNotice({
        error: true,
        text: `Còn ${Object.keys(found).length} mục chưa hợp lệ. Vui lòng kiểm tra các ô được đánh dấu.`,
      });
      const secId = FIELD_SECTION[firstField];
      if (secId) {
        document.getElementById(secId)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return;
    }

    submitRef.current = true;
    setSubmitting(true);

    try {
      const payload = new FormData();
      form.relatedCategoryIds.forEach((id) => payload.append("relatedCategoryIds", String(id)));
      payload.append("title", form.title.trim());
      payload.append("categoryId", form.categoryId);
      payload.append("tags", form.tags.join("\n"));
      payload.append("salaryRange", buildSalary(form));
      payload.append("level", form.level);
      payload.append("experience", form.experience);
      payload.append("education", form.education);
      payload.append("quantity", form.quantity);
      payload.append("workForm", form.workForm);
      payload.append("jobType", form.jobType);
      payload.append("province", form.province);
      payload.append("description", clean(form.description).join("\n"));
      payload.append("requirements", clean(form.requirements).join("\n"));
      payload.append("requiredKnowledge", form.requiredKnowledge.join("\n"));
      payload.append("requiredSkills", form.requiredSkills.join("\n"));
      payload.append("preferredSkills", form.preferredSkills.join("\n"));
      payload.append("benefits", clean(form.benefits).join("\n"));
      payload.append("extraBenefits", form.extraBenefits.join("\n"));
      payload.append("location", clean(form.locations).join("\n"));
      payload.append("workingTime", clean(form.workingTime).join("\n"));
      payload.append("deadline", form.deadline);
      payload.append("isFeatured", String(featured));
      if (file) payload.append("imageFile", file);

      const wasFeatured = featured;
      const res = await jobService.createJobPost(payload);
      reset();
      setNotice({
        error: false,
        text:
          res.data?.message ||
          (wasFeatured
            ? "Đăng tin tuyển dụng nổi bật (PRO) thành công! Bài đăng của bạn đã được gắn nhãn PRO và ưu tiên hiển thị."
            : "Đăng tin tuyển dụng tiêu chuẩn thành công! Bài đăng của bạn đã được hiển thị công khai (không sử dụng lượt tin nổi bật)."),
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error: unknown) {
      const data = (
        error as {
          response?: {
            data?: { message?: string; Message?: string; errors?: Record<string, string[]> } | string;
          };
        }
      ).response?.data;
      setNotice({
        error: true,
        text:
          typeof data === "string"
            ? data
            : data?.message ||
              data?.Message ||
              (data?.errors && Object.values(data.errors).flat().join(" ")) ||
              "Không thể đăng tin. Vui lòng thử lại.",
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      submitRef.current = false;
      setSubmitting(false);
    }
  };

  const inputClass = (hasErr?: boolean) =>
    `w-full rounded-xl border px-3.5 py-2.5 text-sm text-gray-800 dark:text-white bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-60 ${
      hasErr ? "border-red-400" : "border-gray-300 dark:border-gray-700"
    }`;

  const cardClass =
    "rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-sm space-y-5";

  if (isAdmin) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
        <h2 className="text-lg font-bold">Chức năng dành riêng cho Nhà tuyển dụng</h2>
        <p className="mt-2 text-sm">
          Quản trị viên (Admin) không đăng bài tuyển dụng mà thực hiện kiểm soát bài đăng vi phạm và nhắc nhở Nhà tuyển dụng tại mục{" "}
          <a href="/admin/job-posts" className="font-bold underline">
            Kiểm soát bài tuyển dụng
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Đăng tin tuyển dụng chi tiết
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Tin tuyển dụng của bạn sẽ được <strong>hiển thị công khai ngay lập tức</strong> sau khi đăng mà không cần chờ Admin duyệt. Điền đầy đủ các mục có dấu{" "}
          <span className="text-red-500 font-semibold">*</span> và tuân thủ quy định cộng đồng.
        </p>
      </div>

      {notice && (
        <div
          role={notice.error ? "alert" : "status"}
          className={`mb-6 rounded-xl p-4 text-sm font-medium border ${
            notice.error
              ? "bg-red-50 border-red-200 text-red-700"
              : "bg-emerald-50 border-emerald-200 text-emerald-700"
          }`}
        >
          {notice.text}
        </div>
      )}

      {loadError && (
        <div role="alert" className="mb-6 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          Không tải được dữ liệu danh mục ngành nghề.{" "}
          <button type="button" onClick={load} className="underline font-semibold">
            Thử lại
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: MAIN FORM (8 cols) */}
        <form onSubmit={handleSubmit} noValidate className="lg:col-span-8 space-y-6">
          <fieldset disabled={submitting} className="space-y-6">
            {/* 1. THÔNG TIN CƠ BẢN */}
            <section id="sec-basic" className={cardClass}>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white border-b border-gray-100 dark:border-gray-800 pb-3">
                <FiBriefcase className="text-emerald-600" /> 1. Thông tin cơ bản
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2">
                  <label
                    htmlFor="title"
                    className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    Tiêu đề công việc <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="title"
                    type="text"
                    maxLength={255}
                    value={form.title}
                    onChange={(e) => setField("title")(e.target.value)}
                    placeholder="Ví dụ: Nhân viên Kinh doanh B2B, Lập trình viên ReactJS (Junior)"
                    className={inputClass(!!errors.title)}
                  />
                  {errors.title ? (
                    <p className="mt-1 flex items-center gap-1 text-xs text-red-600" role="alert">
                      <FiAlertCircle /> {errors.title}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-gray-400">
                      Nêu rõ vị trí và cấp bậc để ứng viên dễ tìm thấy.
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="categoryId"
                    className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    Ngành nghề chính <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="categoryId"
                    value={form.categoryId}
                    onChange={(e) => setField("categoryId")(e.target.value)}
                    className={inputClass(!!errors.categoryId)}
                  >
                    <option value="">Chọn ngành nghề</option>
                    {categories.map((cat) => (
                      <option key={cat.category_id} value={String(cat.category_id)}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  {errors.categoryId && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-red-600" role="alert">
                      <FiAlertCircle /> {errors.categoryId}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="salary"
                    className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    Mức lương (triệu VNĐ / tháng) <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="salary"
                      type="number"
                      min="0"
                      step="0.5"
                      placeholder="Từ"
                      disabled={form.negotiable}
                      value={form.salaryMin}
                      onChange={(e) => setField("salaryMin")(e.target.value)}
                      aria-label="Lương tối thiểu"
                      className={inputClass(!!errors.salary)}
                    />
                    <span className="text-gray-400">–</span>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      placeholder="Đến"
                      disabled={form.negotiable}
                      value={form.salaryMax}
                      onChange={(e) => setField("salaryMax")(e.target.value)}
                      aria-label="Lương tối đa"
                      className={inputClass(!!errors.salary)}
                    />
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.negotiable}
                        onChange={(e) => setField("negotiable")(e.target.checked)}
                        className="rounded text-emerald-600 focus:ring-emerald-500"
                      />
                      Thỏa thuận
                    </label>
                  </div>
                  {errors.salary && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-red-600" role="alert">
                      <FiAlertCircle /> {errors.salary}
                    </p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label
                    htmlFor="tags"
                    className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    Tag nhóm việc / chuyên môn <span className="text-red-500">*</span>
                  </label>
                  <TagInput
                    id="tags"
                    tags={form.tags}
                    onChange={setField("tags")}
                    suggestions={tagSuggestions}
                    placeholder="VD: Marketing, ReactJS, Kế toán tổng hợp (Enter hoặc dấu phẩy để thêm)"
                    invalid={!!errors.tags}
                  />
                  {errors.tags ? (
                    <p className="mt-1 flex items-center gap-1 text-xs text-red-600" role="alert">
                      <FiAlertCircle /> {errors.tags}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-gray-400">
                      Enter hoặc dấu phẩy để thêm tag. Tag giúp tin xuất hiện đúng nhóm việc và gợi ý ứng viên phù hợp.
                    </p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <span className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Nghề nghiệp liên quan (tùy chọn, tối đa 10)
                  </span>
                  <div className="grid max-h-48 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 overflow-y-auto rounded-xl border border-gray-200 dark:border-gray-700 p-3.5 bg-gray-50/50 dark:bg-gray-800/40">
                    {categories
                      .filter((item) => String(item.category_id) !== String(form.categoryId))
                      .map((item) => {
                        const checked = form.relatedCategoryIds.includes(item.category_id);
                        return (
                          <label
                            key={item.category_id}
                            className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={form.relatedCategoryIds.length >= 10 && !checked}
                              onChange={(e) =>
                                setField("relatedCategoryIds")(
                                  e.target.checked
                                    ? [...form.relatedCategoryIds, item.category_id]
                                    : form.relatedCategoryIds.filter((id) => id !== item.category_id)
                                )
                              }
                              className="rounded text-emerald-600 focus:ring-emerald-500"
                            />
                            {item.name}
                          </label>
                        );
                      })}
                  </div>
                </div>
              </div>
            </section>

            {/* 2. THÔNG TIN CHUNG */}
            <section id="sec-general" className={cardClass}>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white border-b border-gray-100 dark:border-gray-800 pb-3">
                <FiAward className="text-emerald-600" /> 2. Thông tin chung
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                <div>
                  <label
                    htmlFor="level"
                    className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    Cấp bậc <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="level"
                    value={form.level}
                    onChange={(e) => setField("level")(e.target.value)}
                    className={inputClass(!!errors.level)}
                  >
                    <option value="">Chọn cấp bậc</option>
                    {LEVEL_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {errors.level && (
                    <p className="mt-1 text-xs text-red-600">{errors.level}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="experience"
                    className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    Kinh nghiệm <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="experience"
                    value={form.experience}
                    onChange={(e) => setField("experience")(e.target.value)}
                    className={inputClass(!!errors.experience)}
                  >
                    <option value="">Chọn kinh nghiệm</option>
                    {EXPERIENCE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {errors.experience && (
                    <p className="mt-1 text-xs text-red-600">{errors.experience}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="education"
                    className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    Học vấn <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="education"
                    value={form.education}
                    onChange={(e) => setField("education")(e.target.value)}
                    className={inputClass(!!errors.education)}
                  >
                    <option value="">Chọn học vấn</option>
                    {EDUCATION_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {errors.education && (
                    <p className="mt-1 text-xs text-red-600">{errors.education}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="quantity"
                    className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    Số lượng tuyển <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="quantity"
                    type="number"
                    min="1"
                    max="100000"
                    value={form.quantity}
                    onChange={(e) => setField("quantity")(e.target.value)}
                    className={inputClass(!!errors.quantity)}
                  />
                  {errors.quantity && (
                    <p className="mt-1 text-xs text-red-600">{errors.quantity}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="workForm"
                    className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    Hình thức làm việc <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="workForm"
                    value={form.workForm}
                    onChange={(e) => setField("workForm")(e.target.value)}
                    className={inputClass(!!errors.workForm)}
                  >
                    <option value="">Chọn hình thức</option>
                    {WORK_FORM_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {errors.workForm && (
                    <p className="mt-1 text-xs text-red-600">{errors.workForm}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="jobType"
                    className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    Loại hình làm việc <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="jobType"
                    value={form.jobType}
                    onChange={(e) => setField("jobType")(e.target.value)}
                    className={inputClass(!!errors.jobType)}
                  >
                    <option value="">Chọn loại hình</option>
                    {JOB_TYPE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {errors.jobType && (
                    <p className="mt-1 text-xs text-red-600">{errors.jobType}</p>
                  )}
                </div>
              </div>
            </section>

            {/* 3. MÔ TẢ CÔNG VIỆC */}
            <section id="sec-description" className={cardClass}>
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white">
                  <FiFileText className="text-emerald-600" /> 3. Mô tả công việc{" "}
                  <span className="text-red-500">*</span>
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Mỗi ý là một đầu việc cụ thể, ngắn gọn — tránh viết thành đoạn văn dài.
                </p>
              </div>
              <ListEditor
                id="description"
                items={form.description}
                onChange={setField("description")}
                invalid={!!errors.description}
                placeholder="VD: Tư vấn, giới thiệu sản phẩm cho khách hàng doanh nghiệp"
              />
              {errors.description && (
                <p className="flex items-center gap-1 text-xs text-red-600" role="alert">
                  <FiAlertCircle /> {errors.description}
                </p>
              )}
            </section>

            {/* 4. YÊU CẦU ỨNG VIÊN + KỸ NĂNG */}
            <section id="sec-requirements" className={cardClass}>
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white">
                  <FiCheckCircle className="text-emerald-600" /> 4. Yêu cầu ứng viên{" "}
                  <span className="text-red-500">*</span>
                </h2>
              </div>
              <ListEditor
                id="requirements"
                items={form.requirements}
                onChange={setField("requirements")}
                invalid={!!errors.requirements}
                placeholder="VD: Tốt nghiệp Cao đẳng/Đại học chuyên ngành Kinh tế, Công nghệ thông tin..."
              />
              {errors.requirements && (
                <p className="flex items-center gap-1 text-xs text-red-600" role="alert">
                  <FiAlertCircle /> {errors.requirements}
                </p>
              )}

              <div className="rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 p-4 space-y-4">
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  Kỹ năng & kiến thức{" "}
                  <span className="text-xs font-normal text-gray-500">
                    (kỹ năng bắt buộc dùng để đối chiếu bài đánh giá năng lực)
                  </span>
                </p>

                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="requiredKnowledge"
                      className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300"
                    >
                      <FiBookOpen className="text-emerald-600" /> Kiến thức cần có
                    </label>
                    <TagInput
                      id="requiredKnowledge"
                      tags={form.requiredKnowledge}
                      onChange={setField("requiredKnowledge")}
                      maxTags={15}
                      maxLength={100}
                      placeholder="VD: Kế toán tài chính, OOP, RESTful API"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="requiredSkills"
                      className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300"
                    >
                      <FiCheckCircle className="text-emerald-600" /> Kỹ năng cần có{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <TagInput
                      id="requiredSkills"
                      tags={form.requiredSkills}
                      onChange={setField("requiredSkills")}
                      maxTags={15}
                      maxLength={100}
                      placeholder="VD: Giao tiếp, Excel, ReactJS, SQL"
                      invalid={!!errors.requiredSkills}
                    />
                    {errors.requiredSkills && (
                      <p className="mt-1 text-xs text-red-600" role="alert">
                        {errors.requiredSkills}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="preferredSkills"
                      className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300"
                    >
                      <FiStar className="text-emerald-600" /> Kỹ năng nên có (Điểm cộng)
                    </label>
                    <TagInput
                      id="preferredSkills"
                      tags={form.preferredSkills}
                      onChange={setField("preferredSkills")}
                      maxTags={15}
                      maxLength={100}
                      placeholder="VD: Tiếng Anh giao tiếp, Docker, AWS"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* 5. QUYỀN LỢI */}
            <section id="sec-benefits" className={cardClass}>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white">
                <FiGift className="text-emerald-600" /> 5. Quyền lợi ứng viên{" "}
                <span className="text-red-500">*</span>
              </h2>
              <ListEditor
                id="benefits"
                items={form.benefits}
                onChange={setField("benefits")}
                invalid={!!errors.benefits}
                placeholder="VD: Thu nhập 12 - 20 triệu (lương cứng + hoa hồng)"
              />
              {errors.benefits && (
                <p className="flex items-center gap-1 text-xs text-red-600" role="alert">
                  <FiAlertCircle /> {errors.benefits}
                </p>
              )}

              <div className="rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 p-4 space-y-2">
                <label
                  htmlFor="extraBenefits"
                  className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300"
                >
                  <FiGift className="text-emerald-600" /> Quyền lợi bổ sung (nếu có)
                </label>
                <TagInput
                  id="extraBenefits"
                  tags={form.extraBenefits}
                  onChange={setField("extraBenefits")}
                  maxTags={15}
                  maxLength={100}
                  placeholder="VD: Du lịch hằng năm, Laptop, Thưởng tháng 13"
                />
              </div>
            </section>

            {/* 6. ĐỊA ĐIỂM & THỜI GIAN */}
            <section id="sec-location" className={cardClass}>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white border-b border-gray-100 dark:border-gray-800 pb-3">
                <FiMapPin className="text-emerald-600" /> 6. Địa điểm & thời gian
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="province"
                    className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    Khu vực (Tỉnh / Thành phố) <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="province"
                    value={form.province}
                    onChange={(e) => setField("province")(e.target.value)}
                    className={inputClass(!!errors.province)}
                  >
                    <option value="">Chọn tỉnh / thành phố</option>
                    {PROVINCES.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                  {errors.province && (
                    <p className="mt-1 text-xs text-red-600">{errors.province}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="deadline"
                    className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    Hạn ứng tuyển <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="deadline"
                    type="date"
                    min={minDeadline}
                    value={form.deadline}
                    onChange={(e) => setField("deadline")(e.target.value)}
                    className={inputClass(!!errors.deadline)}
                  />
                  {errors.deadline && (
                    <p className="mt-1 text-xs text-red-600">{errors.deadline}</p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label
                    htmlFor="locations"
                    className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    <FiMapPin className="text-emerald-600" /> Địa chỉ làm việc cụ thể{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <ListEditor
                    id="locations"
                    items={form.locations}
                    onChange={setField("locations")}
                    maxItems={10}
                    invalid={!!errors.locations}
                    placeholder="VD: Tầng 5, 123 Nguyễn Trãi, Thanh Xuân, Hà Nội"
                  />
                  {errors.locations && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-red-600" role="alert">
                      <FiAlertCircle /> {errors.locations}
                    </p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label
                    htmlFor="workingTime"
                    className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    <FiClock className="text-emerald-600" /> Thời gian làm việc
                  </label>
                  <ListEditor
                    id="workingTime"
                    items={form.workingTime}
                    onChange={setField("workingTime")}
                    maxItems={10}
                    placeholder="VD: Thứ 2 - Thứ 6 (08:30 - 17:30)"
                  />
                </div>
              </div>
            </section>

            {/* 7. ẢNH & GÓI PRO */}
            <section className={cardClass}>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white">
                <FiImage className="text-emerald-600" /> Hình ảnh & Tùy chọn nổi bật{" "}
                <span className="text-xs font-normal text-gray-400">(không bắt buộc)</span>
              </h2>
              <div>
                <label
                  htmlFor="job-image"
                  className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  Ảnh đại diện nơi làm việc (JPG, PNG, WebP; tối đa 5 MB)
                </label>
                <input
                  id="job-image"
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className={inputClass(false)}
                  onChange={(e) => {
                    const selected = e.target.files?.[0];
                    if (
                      selected &&
                      (selected.size > 5 * 1024 * 1024 ||
                        !["image/jpeg", "image/png", "image/webp"].includes(selected.type))
                    ) {
                      setFile(null);
                      e.target.value = "";
                      setNotice({
                        error: true,
                        text: "Chọn ảnh JPG, PNG hoặc WebP không quá 5 MB.",
                      });
                    } else {
                      setFile(selected || null);
                    }
                  }}
                />
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 dark:border-gray-700 dark:bg-gray-800/50">
                <label className="flex items-start gap-2.5 text-sm font-medium text-gray-800 dark:text-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <span>Sử dụng gói trả phí còn hiệu lực của doanh nghiệp (Đăng dạng Tin nổi bật - PRO)</span>
                    <p className="mt-1 text-xs font-normal text-gray-500 dark:text-gray-400">
                      {featured
                        ? "✓ Đang bật: Bài đăng này sẽ được gắn nhãn PRO nổi bật và ưu tiên đẩy top theo gói dịch vụ của bạn."
                        : "Đang tắt: Bài đăng sẽ hiển thị ở dạng tin tiêu chuẩn (thường), giúp bạn tiết kiệm lượt đăng tin nổi bật cho các vị trí quan trọng hơn."}
                    </p>
                  </div>
                </label>
              </div>
            </section>

            {/* ACTIONS */}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={reset}
                disabled={submitting}
                className="rounded-xl border border-gray-300 dark:border-gray-700 px-5 py-3 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 transition"
              >
                Làm mới
              </button>
              <button
                type="submit"
                disabled={loading || loadError || submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition disabled:opacity-50"
              >
                <FiSend />
                {submitting ? "Đang gửi..." : "Đăng tin tuyển dụng"}
              </button>
            </div>
          </fieldset>
        </form>

        {/* RIGHT COLUMN: STICKY PROGRESS SIDEBAR (4 cols) */}
        <aside
          aria-label="Mức độ hoàn thiện tin"
          className="lg:col-span-4 lg:sticky lg:top-24 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-sm space-y-5"
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-bold text-gray-900 dark:text-white">
                Mức độ hoàn thiện tin
              </p>
              <span className="text-xs font-semibold text-emerald-600">
                {doneCount}/{SECTIONS.length} mục
              </span>
            </div>
            <div
              className="w-full h-2.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={SECTIONS.length}
              aria-valuenow={doneCount}
            >
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300"
                style={{ width: `${(doneCount / SECTIONS.length) * 100}%` }}
              />
            </div>
          </div>

          <ul className="space-y-2">
            {SECTIONS.map(({ id, label, icon: Icon }) => {
              const done = sectionDone[id];
              return (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                      done
                        ? "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300"
                        : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                    }`}
                  >
                    {done ? (
                      <FiCheckCircle className="text-emerald-600 shrink-0" />
                    ) : (
                      <Icon className="text-gray-400 shrink-0" />
                    )}
                    <span>{label}</span>
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="border-t border-gray-100 dark:border-gray-800 pt-4 space-y-2.5 text-xs text-gray-500 dark:text-gray-400">
            <p className="flex items-start gap-2">
              <FiTag className="text-emerald-600 shrink-0 mt-0.5" />
              <span>Tag và Khu vực giúp tin được lọc & gợi ý chính xác tới ứng viên.</span>
            </p>
            <p className="flex items-start gap-2">
              <FiUsers className="text-emerald-600 shrink-0 mt-0.5" />
              <span>Tóm tắt kỹ năng giúp hệ thống đối chiếu bài đánh giá năng lực.</span>
            </p>
            <p className="flex items-start gap-2">
              <FiDollarSign className="text-emerald-600 shrink-0 mt-0.5" />
              <span>Tin có mức lương cụ thể thường nhận nhiều hồ sơ ứng tuyển hơn.</span>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
