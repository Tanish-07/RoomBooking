import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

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

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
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

  protected selectedRoom: RoomName = 'Deck';
  protected selectedDate = this.dateOptions[0].value;
  protected selectedStartPeriod: BookingPeriod = 'Morning';
  protected selectedEndPeriod: BookingPeriod = 'Afternoon';
  protected selectedStartTime = '';
  protected selectedEndTime = '';
  protected name = '';
  protected email = '';
  protected message = '';
  protected bookingStatus = '';
  protected otpDialogOpen = false;
  protected otpInput = '';
  protected generatedOtp = '';
  protected otpDestination = '';
  protected otpMessage = '';

  protected readonly periodRanges: PeriodTimerange[] = [
    { period: 'Morning', startHour: 8, endHour: 12 },
    { period: 'Afternoon', startHour: 12, endHour: 17 },
    { period: 'Evening', startHour: 17, endHour: 20 },
  ];

  protected get calendarMonthLabel(): string {
    return this.calendarAnchorDate.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }

  protected get calendarGrid(): Array<CalendarDay | null> {
    return this.buildCalendarGrid(this.calendarAnchorDate);
  }

  protected get bookedSlots(): string[] {
    return [];
  }

  protected get selectedDateLabel(): string {
    const match = this.dateOptions.find((date) => date.value === this.selectedDate);
    return match ? `${match.dayName}, ${match.month} ${match.dayNumber}` : '';
  }

  protected get startTimeSlots(): TimeSlot[] {
    return this.getTimeSlotsForPeriod(this.selectedStartPeriod);
  }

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
  }

  protected onDateChange(date: string): void {
    this.selectedDate = date;
    this.resetTimeSelection();
    this.syncCalendarAnchor(date);
  }

  protected toggleCalendar(): void {
    this.calendarOpen = !this.calendarOpen;
    if (this.calendarOpen) {
      this.syncCalendarAnchor(this.selectedDate);
    }
  }

  protected closeCalendar(): void {
    this.calendarOpen = false;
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
    return this.bookedSlots.includes(time);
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

  protected openOtpDialog(): void {
    if (!this.validateBookingForm()) {
      return;
    }

    this.generatedOtp = this.createOtp();
    this.otpInput = '';
    this.otpDestination = this.email;
    this.otpMessage = `OTP generated for ${this.email}. Enter the 6-digit code to confirm your booking.`;
    this.otpDialogOpen = true;
    this.bookingStatus = 'OTP sent. Check the dialog to confirm your email address.';
  }

  protected confirmOtp(): void {
    if (!this.otpInput.trim()) {
      this.otpMessage = 'Enter the OTP before confirming.';
      return;
    }

    if (this.otpInput.trim() !== this.generatedOtp) {
      this.otpMessage = 'Incorrect OTP. Please try again.';
      return;
    }

    this.otpDialogOpen = false;
    this.bookingStatus = `Booking confirmed for ${this.selectedRoom} on ${this.selectedDateLabel} from ${this.selectedStartTime} to ${this.selectedEndTime}.`;
    this.otpInput = '';
    this.generatedOtp = '';
    this.otpMessage = '';
    this.selectedStartTime = '';
    this.selectedEndTime = '';
    this.name = '';
    this.email = '';
    this.message = '';
  }

  protected closeOtpDialog(): void {
    this.otpDialogOpen = false;
    this.otpInput = '';
    this.generatedOtp = '';
    this.otpMessage = '';
  }

  private validateBookingForm(): boolean {
    if (!this.selectedDate || !this.selectedStartTime || !this.selectedEndTime) {
      this.bookingStatus = 'Select a date, start time, and end time before booking.';
      return false;
    }

    if (!this.name.trim() || !this.email.trim()) {
      this.bookingStatus = 'Enter your name and email before booking.';
      return false;
    }

    if (this.toMinutes(this.selectedEndTime) <= this.toMinutes(this.selectedStartTime)) {
      this.bookingStatus = 'The end time must be later than the start time.';
      return false;
    }

    return true;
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
      return slotHour >= range.startHour && slotHour < range.endHour && !this.isSlotBooked(slot.value);
    });
  }

  private createOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  private toMinutes(value: string): number {
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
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
