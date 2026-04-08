import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, timeout } from 'rxjs';

type BookingPeriod = 'Morning' | 'Afternoon' | 'Evening';
type RoomName = 'Bunker' | 'Deck' | 'Armory' | 'Vault' | 'Reception' | 'War Room' | 'Garage';

interface DateChip {
  value: string;
  dayName: string;
  month: string;
  dayNumber: string;
}

interface CalendarDay {
  value: string;
  label: string;
  inMonth: boolean;
  isToday: boolean;
}

interface TimeSlot {
  value: string;
  label: string;
  period: BookingPeriod;
}

interface PeriodTimerange {
  period: BookingPeriod;
  startHour: number;
  endHour: number;
}

interface BookingRecord {
  Booking_Venue?: string;
  Booking_Venue_id?: string;
  Booking_BookingDate?: string;
  Booking_TimeSlots?: string | { Start_Time?: string; End_Time?: string };
  Booking_TimeSlots_Start_Time?: string;
  Booking_TimeSlots_End_Time?: string;
}

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  protected readonly rooms: RoomName[] = [
    'Bunker',
    'Deck',
    'Armory',
    'Vault',
    'Reception',
    'War Room',
    'Garage',
  ];

  protected readonly periods: BookingPeriod[] = ['Morning', 'Afternoon', 'Evening'];

  protected readonly timeSlots: TimeSlot[] = [
    { value: '08:00', label: '08:00', period: 'Morning' },
    { value: '08:30', label: '08:30', period: 'Morning' },
    { value: '09:00', label: '09:00', period: 'Morning' },
    { value: '09:30', label: '09:30', period: 'Morning' },
    { value: '10:00', label: '10:00', period: 'Morning' },
    { value: '10:30', label: '10:30', period: 'Morning' },
    { value: '11:00', label: '11:00', period: 'Morning' },
    { value: '11:30', label: '11:30', period: 'Morning' },
    { value: '12:00', label: '12:00', period: 'Afternoon' },
    { value: '12:30', label: '12:30', period: 'Afternoon' },
    { value: '13:00', label: '13:00', period: 'Afternoon' },
    { value: '13:30', label: '13:30', period: 'Afternoon' },
    { value: '14:00', label: '14:00', period: 'Afternoon' },
    { value: '14:30', label: '14:30', period: 'Afternoon' },
    { value: '15:00', label: '15:00', period: 'Afternoon' },
    { value: '15:30', label: '15:30', period: 'Afternoon' },
    { value: '16:00', label: '16:00', period: 'Evening' },
    { value: '16:30', label: '16:30', period: 'Evening' },
    { value: '17:00', label: '17:00', period: 'Evening' },
    { value: '17:30', label: '17:30', period: 'Evening' },
    { value: '18:00', label: '18:00', period: 'Evening' },
    { value: '18:30', label: '18:30', period: 'Evening' },
    { value: '19:00', label: '19:00', period: 'Evening' },
    { value: '19:30', label: '19:30', period: 'Evening' },
    { value: '20:00', label: '20:00', period: 'Evening' },
  ];

  protected readonly dateOptions = this.buildDateOptions();

  protected calendarOpen = false;
  protected calendarAnchorDate = new Date();

  protected selectedRoom: RoomName | '' = '';
  protected selectedDate = this.dateOptions[0].value;
  protected selectedStartPeriod: BookingPeriod = 'Morning';
  protected selectedEndPeriod: BookingPeriod = 'Afternoon';
  protected selectedStartTime = '';
  protected selectedEndTime = '';
  protected name = '';
  protected email = '';
  protected message = '';
  protected otpAlertMessage = '';
  protected otpAlertType: 'success' | 'error' | 'info' = 'info';
  protected loadingUpcoming = false;
  protected isSendingOtp = false;
  protected isCreatingBooking = false;

  private readonly generateOtpUrl =
    'https://ebnro45a9h.execute-api.ap-south-1.amazonaws.com/v2/generate&SendOTP';
  private readonly upcomingBookingUrl =
    'https://fkcbsxxja7.execute-api.ap-south-1.amazonaws.com/alpha/get-upcoming_Booking-select';

  private readonly bookedSlots = new Set<string>();
  private upcomingBookings: BookingRecord[] = [];
  protected readonly periodRanges: PeriodTimerange[] = [
    { period: 'Morning', startHour: 8, endHour: 12 },
    { period: 'Afternoon', startHour: 12, endHour: 17 },
    { period: 'Evening', startHour: 17, endHour: 20 },
  ];

  constructor(private readonly http: HttpClient) {}

  public ngOnInit(): void {
    void this.loadUpcomingBookings();
  }
//Calend code start hua 
  protected get calendarMonthLabel(): string {
    return this.calendarAnchorDate.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }

  protected get calendarGrid(): Array<CalendarDay | null> {
    return this.buildCalendarGrid(this.calendarAnchorDate);
  }

  //set start time
  protected get startTimeSlots(): TimeSlot[] {
    return this.getTimeSlotsForPeriod(this.selectedStartPeriod);
  }
  //set end time
  protected get endTimeSlots(): TimeSlot[] {
    const endPeriodSlots = this.getTimeSlotsForPeriod(this.selectedEndPeriod);
    const startMinutes = this.selectedStartTime ? this.toMinutes(this.selectedStartTime) : -1;

    return endPeriodSlots.filter((slot) => {
      if (startMinutes === -1) {
        return true;
      }
      return this.toMinutes(slot.value) > startMinutes;
    });
  }

  protected onRoomChange(room: RoomName): void {
    this.selectedRoom = room;
    this.resetTimeSelection();
    this.applyBookedSlotsForSelection();
  }

  protected onDateChange(date: string): void {
    this.selectedDate = date;
    this.resetTimeSelection();
    this.syncCalendarAnchor(date);
    this.applyBookedSlotsForSelection();
  }

  protected toggleCalendar(): void {
    this.calendarOpen = !this.calendarOpen;
    if (this.calendarOpen) {
      this.syncCalendarAnchor(this.selectedDate);
    }
  }

  protected previousMonth(): void {
    this.calendarAnchorDate = new Date(
      this.calendarAnchorDate.getFullYear(),
      this.calendarAnchorDate.getMonth() - 1,
      1,
    );
  }

  protected nextMonth(): void {
    this.calendarAnchorDate = new Date(
      this.calendarAnchorDate.getFullYear(),
      this.calendarAnchorDate.getMonth() + 1,
      1,
    );
  }

  protected selectCalendarDay(day: CalendarDay): void {
    if (!day.inMonth) {
      return;
    }

    this.onDateChange(day.value);
    this.calendarOpen = false;
  }

  protected onPeriodChange(period: BookingPeriod): void {
    this.selectedStartPeriod = period;
    this.selectedStartTime = '';
    this.selectedEndTime = '';
  }

  protected onEndPeriodChange(period: BookingPeriod): void {
    this.selectedEndPeriod = period;
    this.selectedEndTime = '';
  }

  protected selectStartTime(time: string): void {
    this.selectedStartTime = time;
    if (this.selectedEndTime && this.toMinutes(this.selectedEndTime) <= this.toMinutes(time)) {
      this.selectedEndTime = '';
    }
  }

  protected selectEndTime(time: string): void {
    if (this.canSelectEndTime(time)) {
      this.selectedEndTime = time;
    }
  }

  protected isSlotBooked(time: string): boolean {
    return this.bookedSlots.has(time);
  }

  protected canSelectEndTime(time: string): boolean {
    if (!this.selectedStartTime) {
      return true;
    }

    return this.toMinutes(time) > this.toMinutes(this.selectedStartTime);
  }

  protected isStartSelected(time: string): boolean {
    return this.selectedStartTime === time;
  }

  protected isEndSelected(time: string): boolean {
    return this.selectedEndTime === time;
  }

  protected async openOtpDialog(): Promise<void> {
    if (!this.validateBookingForm()) {
      this.otpAlertType = 'error';
      this.otpAlertMessage = 'Fill all fields and select a valid time range.';
      return;
    }

    this.isSendingOtp = true;
    this.otpAlertMessage = '';

    void firstValueFrom(
      this.http
        .post(
          this.generateOtpUrl,
          {
            email: this.email.trim(),
          },
          { responseType: 'text' },
        )
        .pipe(timeout(12000)),
    )
      .then(() => {
        this.otpAlertType = 'success';
        this.otpAlertMessage = `OTP sent successfully to ${this.email.trim()}.`;
        this.showOtpSuccessAlert(this.otpAlertMessage);
      })
      .catch(() => {
        this.otpAlertType = 'error';
        this.otpAlertMessage = 'OTP request is delayed or failed. Please try again.';
      })
      .finally(() => {
        this.isSendingOtp = false;
      });
  }

  private validateBookingForm(): boolean {
    return Boolean(
      this.selectedRoom &&
      this.selectedDate &&
        this.selectedStartTime &&
        this.selectedEndTime &&
        this.name.trim() &&
        this.email.trim() &&
        this.toMinutes(this.selectedEndTime) > this.toMinutes(this.selectedStartTime),
    );
  }

  private showOtpSuccessAlert(message: string): void {
    if (typeof window !== 'undefined' && typeof window.alert === 'function') {
      window.alert(message);
    }
  }

  private resetTimeSelection(): void {
    this.selectedStartTime = '';
    this.selectedEndTime = '';
  }

  private getTimeSlotsForPeriod(period: BookingPeriod): TimeSlot[] {
    const range = this.periodRanges.find((r) => r.period === period);
    if (!range) {
      return [];
    }

    return this.timeSlots.filter((slot) => {
      const slotHour = this.toMinutes(slot.value) / 60;
      return slotHour >= range.startHour && slotHour < range.endHour;
    });
  }

  private toMinutes(value: string): number {
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
  }

  private async loadUpcomingBookings(): Promise<void> {
    this.loadingUpcoming = true;

    try {
      const response = await firstValueFrom(this.http.get<unknown>(this.upcomingBookingUrl));
      this.upcomingBookings = this.extractRecords(response);
      this.applyBookedSlotsForSelection();
    } catch {
      this.upcomingBookings = [];
      this.bookedSlots.clear();
      this.otpAlertType = 'error';
      this.otpAlertMessage =
        'Could not load upcoming bookings. Booked slot indicators may be incomplete.';
    } finally {
      this.loadingUpcoming = false;
    }
  }

  private applyBookedSlotsForSelection(): void {
    this.bookedSlots.clear();

    const selectedVenue = this.normalizeVenue(this.selectedRoom);
    const selectedDate = this.toApiDate(this.selectedDate);

    for (const record of this.upcomingBookings) {
      const venue = this.normalizeVenue(record.Booking_Venue ?? '');
      const bookingDate = this.normalizeApiDate(record.Booking_BookingDate ?? '');

      if (venue !== selectedVenue || bookingDate !== selectedDate) {
        continue;
      }

      const timeslots = this.extractTimeSlots(record);
      this.markBookedRange(timeslots.start, timeslots.end);
    }
  }

  private extractRecords(response: unknown): BookingRecord[] {
    if (Array.isArray(response)) {
      return response as BookingRecord[];
    }

    if (!response || typeof response !== 'object') {
      return [];
    }

    const payload = response as Record<string, unknown>;
    const body = payload['body'];

    if (Array.isArray(payload['data'])) {
      return payload['data'] as BookingRecord[];
    }

    if (Array.isArray(payload['items'])) {
      return payload['items'] as BookingRecord[];
    }

    if (Array.isArray(payload['records'])) {
      return payload['records'] as BookingRecord[];
    }

    if (Array.isArray(payload['meta'])) {
      return payload['meta'] as BookingRecord[];
    }

    if (typeof body === 'string') {
      try {
        const parsed = JSON.parse(body) as unknown;
        if (Array.isArray(parsed)) {
          return parsed as BookingRecord[];
        }
      } catch {
        return [];
      }
    }

    return [];
  }

  private markBookedRange(startTime: string, endTime: string): void {
    const start = this.toMinutesSafe(startTime);
    const end = this.toMinutesSafe(endTime);

    if (start === null || end === null || end <= start) {
      return;
    }

    for (let minute = start; minute < end; minute += 30) {
      this.bookedSlots.add(this.minutesToTime(minute));
    }
  }

  private extractTimeSlots(record: BookingRecord): { start: string; end: string } {
    const directStart = record.Booking_TimeSlots_Start_Time ?? '';
    const directEnd = record.Booking_TimeSlots_End_Time ?? '';

    if (directStart && directEnd) {
      return { start: directStart, end: directEnd };
    }

    const timeSlots = record.Booking_TimeSlots;

    if (typeof timeSlots === 'string') {
      try {
        const parsed = JSON.parse(timeSlots) as { Start_Time?: string; End_Time?: string };
        return {
          start: parsed.Start_Time ?? '',
          end: parsed.End_Time ?? '',
        };
      } catch {
        return { start: '', end: '' };
      }
    }

    if (timeSlots && typeof timeSlots === 'object') {
      return {
        start: timeSlots.Start_Time ?? '',
        end: timeSlots.End_Time ?? '',
      };
    }

    return { start: '', end: '' };
  }

  private toMinutesSafe(value: string): number | null {
    const parts = value.split(':').map(Number);

    if (parts.length !== 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) {
      return null;
    }

    return parts[0] * 60 + parts[1];
  }

  private minutesToTime(value: number): string {
    const hours = `${Math.floor(value / 60)}`.padStart(2, '0');
    const minutes = `${value % 60}`.padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  private normalizeVenue(value: string): string {
    return value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  }

  private normalizeApiDate(value: string): string {
    const compact = value.trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(compact)) {
      const [year, month, day] = compact.split('-');
      return `${day}/${month}/${year}`;
    }

    return compact;
  }

  private toApiDate(value: string): string {
    const [year, month, day] = value.split('-');
    return `${day}/${month}/${year}`;
  }

  private buildDateOptions(): DateChip[] {
    const startDate = new Date();
    const options: DateChip[] = [];

    for (let index = 0; index < 8; index += 1) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + index);

      options.push({
        value: this.toDateKey(date),
        dayName: date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase(),
        month: date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
        dayNumber: date.getDate().toString(),
      });
    }

    return options;
  }

  private syncCalendarAnchor(dateValue: string): void {
    const [year, month, day] = dateValue.split('-').map(Number);
    this.calendarAnchorDate = new Date(year, month - 1, day);
  }

  private buildCalendarGrid(anchorDate: Date): Array<CalendarDay | null> {
    const year = anchorDate.getFullYear();
    const month = anchorDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startPadding = (firstOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPreviousMonth = new Date(year, month, 0).getDate();
    const todayKey = this.toDateKey(new Date());
    const cells: Array<CalendarDay | null> = [];

    for (let index = startPadding - 1; index >= 0; index -= 1) {
      const dayNumber = daysInPreviousMonth - index;
      const date = new Date(year, month - 1, dayNumber);
      cells.push({
        value: this.toDateKey(date),
        label: dayNumber.toString(),
        inMonth: false,
        isToday: this.toDateKey(date) === todayKey,
      });
    }

    for (let dayNumber = 1; dayNumber <= daysInMonth; dayNumber += 1) {
      const date = new Date(year, month, dayNumber);
      cells.push({
        value: this.toDateKey(date),
        label: dayNumber.toString(),
        inMonth: true,
        isToday: this.toDateKey(date) === todayKey,
      });
    }

    while (cells.length % 7 !== 0) {
      const dayNumber = cells.length - startPadding - daysInMonth + 1;
      const date = new Date(year, month + 1, dayNumber);
      cells.push({
        value: this.toDateKey(date),
        label: dayNumber.toString(),
        inMonth: false,
        isToday: this.toDateKey(date) === todayKey,
      });
    }

    return cells;
  }

  private toDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

}
