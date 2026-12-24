export type TourCategory = 'cultural' | 'nature' | 'gastronomy' | 'events' | 'adventure';

export type TourType = 'excursion' | 'event';

export type SeatStatus = 'available' | 'limited' | 'soldout';

export type AvailabilityFilter = 'all' | 'available' | 'soldout' | 'registered';

export type SortOption =
  | 'date-asc'
  | 'date-desc'
  | 'price-asc'
  | 'price-desc'
  | 'seats-desc'
  | 'seats-asc'
  | 'rating-desc'
  | 'title-asc';

export type GalleryCategory = 'architecture' | 'nature' | 'culture';

export type GalleryFitMode = 'cover' | 'contain' | 'fill' | 'scale-down';

export type GalleryObjectPosition = 'center' | 'top' | 'bottom';

export type RouteName = 'about' | 'tours' | 'schedule' | 'calendar' | 'gallery' | 'contacts';

export type ToastType = 'info' | 'success' | 'error';

export interface TourScheduleStep {
  time: string;
  activity: string;
}

export interface Tour {
  id: string;
  title: string;
  category: TourCategory;
  type: TourType;
  location: string;
  date: string;
  time: string;
  duration: string;
  price: number;
  totalSeats: number;
  bookedSeats: number;
  guide: string;
  difficulty?: string;
  rating: number;
  image: string;
  shortDescription: string;
  description: string;
  meetingPoint: string;
  highlights: string[];
  schedule: TourScheduleStep[];
}

export interface Registration {
  bookingId: string;
  tourId: string;
  seats: number;
  fullName: string;
  email: string;
  phone: string;
  notes?: string;
  registeredAt?: string;
}

export interface RegistrationInput {
  fullName?: string;
  email?: string;
  phone?: string;
  seats?: number;
  notes?: string;
}

export interface ContactFormInput {
  name?: string;
  email?: string;
  message?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export interface SeatMetrics {
  totalSeats: number;
  bookedSeats: number;
  freeSeats: number;
  userSeats: number;
  occupancyPercent: number;
  status: SeatStatus;
}

export interface BureauHighlight {
  id?: string;
  title: string;
  description: string;
  icon?: string;
}

export interface BureauStat {
  label: string;
  value: string;
}

export interface Guide {
  id?: string;
  name: string;
  role: string;
  languages: string[];
  experienceYears: number;
  specialty: string;
}

export interface HeroSlide {
  id?: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaHash: string;
  image: string;
  alt?: string;
}

export interface Office {
  id: string;
  name: string;
  isMain?: boolean;
  address: string;
  phone: string;
  email: string;
  hours: string;
  lat: number;
  lng: number;
  bbox?: string;
}

export interface BureauData {
  name: string;
  shortName?: string;
  tagline?: string;
  foundedYear: number;
  licenseNumber: string;
  mission: string;
  aboutParagraphs: string[];
  highlights: BureauHighlight[];
  stats: BureauStat[];
  guides: Guide[];
  slides: HeroSlide[];
  offices: Office[];
  defaultRegistrations?: Registration[];
}

export interface GalleryItem {
  id: string;
  title: string;
  location: string;
  category: GalleryCategory;
  orientation: string;
  originalWidth: number;
  originalHeight: number;
  url: string;
  caption: string;
}

export interface AppData {
  bureau: BureauData;
  tours: Tour[];
  gallery: GalleryItem[];
}

export interface TourFilters {
  search?: string;
  category?: TourCategory | 'all' | string;
  type?: TourType | 'all' | string;
  availability?: AvailabilityFilter | string;
  maxPrice?: string;
  sortBy?: SortOption | string;
  page?: number;
  pageSize?: number;
}

export interface ResolvedTourFilters {
  search: string;
  category: string;
  type: string;
  availability: string;
  maxPrice: string;
  sortBy: SortOption;
  page: number;
  pageSize: number;
}

export interface ScheduleFilter {
  search: string;
  category: string;
}

export interface GalleryState {
  fitMode: GalleryFitMode;
  objectPosition: GalleryObjectPosition;
  category: string;
  search: string;
}

export interface CalendarState {
  year: number;
  month: number;
  selectedDate: string | null;
}

export interface AppState {
  bureau: BureauData | null;
  tours: Tour[];
  toursById: Record<string, Tour>;
  gallery: GalleryItem[];
  registrations: Registration[];
  filters: ResolvedTourFilters;
  scheduleFilter: ScheduleFilter;
  galleryState: GalleryState;
  calendarState: CalendarState;
  selectedOfficeId: string | null;
  loaded: boolean;
}

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'> | null | undefined;

export type StoreListener = (state: AppState) => void;

export interface Store {
  getState: () => AppState;
  subscribe: (listener: StoreListener) => () => boolean;
  setData: (payload: AppData) => void;
  getRegistrationsByTourId: () => Record<string, number>;
  getTourById: (tourId: string) => Tour | null;
  getTourMetrics: (tourId: string) => SeatMetrics | null;
  getBookingsForTour: (tourId: string) => Registration[];
  registerForTour: (tourId: string, formData: RegistrationInput) => Registration;
  cancelRegistration: (bookingId: string) => Registration | null;
  updateFilters: (patch: Partial<ResolvedTourFilters>) => void;
  resetFilters: () => void;
  updateScheduleFilter: (patch: Partial<ScheduleFilter>) => void;
  updateGalleryState: (patch: Partial<GalleryState>) => void;
  updateCalendarState: (patch: Partial<CalendarState>) => void;
  setSelectedOffice: (officeId: string) => void;
}

export interface ParsedIsoDate {
  year: number;
  month: number;
  day: number;
}

export interface CalendarCell {
  isoDate: string;
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
}

export interface EnrichedBooking extends Registration {
  tour: Tour;
}

export interface PaginationResult<T> {
  items: T[];
  currentPage: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
}

export interface TourDateGroup {
  date: string;
  tours: Tour[];
}

export interface ParsedRoute {
  route: RouteName;
  params: Record<string, string>;
}

export interface BreadcrumbItem {
  label: string;
  hash: string;
  current: boolean;
}

export interface NormalizedError {
  title: string;
  message: string;
  code: string | number;
  recoverable: boolean;
}

export interface ErrorEntry extends NormalizedError {
  context: string;
  timestamp: string;
}

export interface ErrorHandleOptions {
  context?: string;
  onRetry?: (() => void) | null;
}

export interface ModalOpenOptions {
  title: string;
  contentHtml: string;
  onMount?: (bodyEl: HTMLElement, modal: ModalController) => void;
}

export interface ModalController {
  open: (options: ModalOpenOptions) => void;
  close: () => void;
}

export interface FetchJsonOptions {
  timeoutMs?: number;
  retries?: number;
  fetchImpl?: typeof globalThis.fetch | null;
}
