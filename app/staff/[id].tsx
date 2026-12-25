


import React, {
  useCallback,
  useState,
} from "react";

import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  router,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";

import { useDispatch } from "react-redux";

import {
  deleteStylist,
  getStylistProfile,
  getStylistAttendance,
  getAttendanceSummary,

  type Stylist,
  type StylistProfile,
  type StylistAttendance,
  type AttendanceSummary,
} from "../../src/features/stylist/stylistSlice";

type AppDispatch = any;

const money = (
  value: any
) => {
  return `₹${Number(
    value || 0
  ).toLocaleString("en-IN")}`;
};

const formatTime = (
  value?: string | null
) => {
  if (!value) {
    return "--:--";
  }

  const date =
    new Date(value);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return value;
  }

  return date.toLocaleTimeString(
    "en-IN",
    {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }
  );
};

const formatDate = (
  value?: string
) => {
  if (!value) {
    return "--";
  }

  const date =
    new Date(value);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return value;
  }

  return date.toLocaleDateString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
};

export default function StaffProfileScreen() {
  const dispatch =
    useDispatch<AppDispatch>();

  const params =
    useLocalSearchParams<{
      id?: string | string[];
    }>();

  const id = Array.isArray(
    params.id
  )
    ? params.id[0]
    : params.id;

  const [staff, setStaff] =
    useState<Stylist | null>(
      null
    );

  const [profile, setProfile] =
    useState<StylistProfile | null>(
      null
    );

  const [attendance, setAttendance] =
    useState<StylistAttendance[]>(
      []
    );

  const [summary, setSummary] =
    useState<AttendanceSummary | null>(
      null
    );

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  // =====================================================
  // DATE
  // =====================================================

  // =====================================================
  // DATE & CALENDAR
  // =====================================================

 const formatDateKey = (date: Date) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find(p => p.type === "year")?.value;
  const month = parts.find(p => p.type === "month")?.value;
  const day = parts.find(p => p.type === "day")?.value;

  return `${year}-${month}-${day}`;
};

  const [selectedMonth, setSelectedMonth] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );

  const [selectedDate, setSelectedDate] = useState(
    formatDateKey(new Date())
  );

  const today = formatDateKey(new Date());

  const firstDayOfMonth = formatDateKey(
    new Date(
      selectedMonth.getFullYear(),
      selectedMonth.getMonth(),
      1
    )
  );

  const lastDayOfMonth = formatDateKey(
    new Date(
      selectedMonth.getFullYear(),
      selectedMonth.getMonth() + 1,
      0
    )
  );

  const monthTitle = selectedMonth.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const calendarStartDay = new Date(
    selectedMonth.getFullYear(),
    selectedMonth.getMonth(),
    1
  ).getDay();

  const daysInMonth = new Date(
    selectedMonth.getFullYear(),
    selectedMonth.getMonth() + 1,
    0
  ).getDate();

  const calendarCells = [
    ...Array(calendarStartDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  const attendanceByDate = attendance.reduce(
    (map: Record<string, StylistAttendance>, item) => {
      map[formatDateKey(new Date(item.date))] = item;
      return map;
    },
    {}
  );

  const selectedAttendance = attendanceByDate[selectedDate];

  const changeMonth = (direction: number) => {
    const nextMonth = new Date(
      selectedMonth.getFullYear(),
      selectedMonth.getMonth() + direction,
      1
    );

    setSelectedMonth(nextMonth);

    setSelectedDate(
      formatDateKey(
        new Date(
          nextMonth.getFullYear(),
          nextMonth.getMonth(),
          1
        )
      )
    );
  };
  // =====================================================
  // LOAD
  // =====================================================

  const loadProfile =
    useCallback(async () => {
      if (!id) {
        setLoading(false);

        Alert.alert(
          "Error",
          "Staff ID is missing."
        );

        return;
      }

      try {
        setLoading(true);

        const profileResult =
          await dispatch(
            getStylistProfile({
              id,
              period: "month",
            })
          ).unwrap();

        const loadedProfile =
          profileResult
            ?.data ||
          profileResult;

        setProfile(
          loadedProfile
        );

        setStaff(
          loadedProfile
            ?.stylist ||
            null
        );

        // ================================================
        // ATTENDANCE HISTORY
        // ================================================

        const attendanceResult =
          await dispatch(
            getStylistAttendance({
              stylistId: id,
              startDate: firstDayOfMonth,
endDate: lastDayOfMonth,
            })
          ).unwrap();

        setAttendance(
          attendanceResult
            ?.attendance ||
            []
        );

        // ================================================
        // ATTENDANCE SUMMARY
        // ================================================

        const summaryResult =
          await dispatch(
            getAttendanceSummary({
              stylistId: id,
              startDate: firstDayOfMonth,
endDate: lastDayOfMonth,
            })
          ).unwrap();

        setSummary({
  totalDays: Number(
    summaryResult?.attendance?.totalDays || 0
  ),

  presentDays: Number(
    summaryResult?.attendance?.presentDays || 0
  ),

  absentDays: Number(
    summaryResult?.attendance?.absentDays || 0
  ),

  halfDays: Number(
    summaryResult?.attendance?.halfDays || 0
  ),

  leaveDays: Number(
    summaryResult?.attendance?.leaveDays || 0
  ),

  totalWorkedHours: Number(
    summaryResult?.attendance?.totalWorkedHours || 0
  ),

  totalOvertimeHours: Number(
    summaryResult?.attendance?.totalOvertimeHours || 0
  ),

  basicSalaryEarned: Number(
    summaryResult?.salary?.basicSalaryEarned || 0
  ),

  overtimeSalary: Number(
    summaryResult?.salary?.overtimeSalary || 0
  ),

  totalSalaryEarned: Number(
    summaryResult?.salary?.totalSalaryEarned || 0
  ),
});
      } catch (error: any) {
        console.log(
          "STAFF PROFILE ERROR:",
          error
        );

        Alert.alert(
          "Error",
          String(
            error ||
              "Failed to load staff profile"
          )
        );
      } finally {
        setLoading(false);
      }
    }, [
  dispatch,
  id,
  firstDayOfMonth,
  lastDayOfMonth,
]);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  // =====================================================
  // REFRESH
  // =====================================================

  const refresh =
    async () => {
      try {
        setRefreshing(true);

        await loadProfile();
      } finally {
        setRefreshing(false);
      }
    };

  // =====================================================
  // DELETE
  // =====================================================

  const handleDelete =
    () => {
      if (!staff?._id) {
        return;
      }

      Alert.alert(
        "Delete Staff",
        `Are you sure you want to delete ${staff.name}?`,
        [
          {
            text: "Cancel",
            style: "cancel",
          },

          {
            text: "Delete",
            style: "destructive",

            onPress:
              async () => {
                try {
                  await dispatch(
                    deleteStylist(
                      staff._id
                    )
                  ).unwrap();

                  router.replace(
                    "/staff"
                  );
                } catch (
                  error: any
                ) {
                  Alert.alert(
                    "Error",
                    String(
                      error ||
                        "Failed to delete staff"
                    )
                  );
                }
              },
          },
        ]
      );
    };

  // =====================================================
  // LOADING
  // =====================================================

  if (
    loading &&
    !staff
  ) {
    return (
      <SafeAreaView
        style={styles.safe}
      >
        <StatusBar
          barStyle="dark-content"
          backgroundColor="#F8F2EF"
        />

        <View
          style={
            styles.loader
          }
        >
          <ActivityIndicator
            size="large"
            color="#7E243A"
          />

          <Text
            style={
              styles.loadingText
            }
          >
            Loading staff profile...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // =====================================================
  // EMPTY
  // =====================================================

  if (!staff) {
    return (
      <SafeAreaView
        style={styles.safe}
      >
        <View
          style={styles.empty}
        >
          <Text
            style={
              styles.emptyTitle
            }
          >
            Staff not found
          </Text>

          <Pressable
            style={
              styles.primaryButton
            }
            onPress={() =>
              router.replace(
                "/staff"
              )
            }
          >
            <Text
              style={
                styles.primaryButtonText
              }
            >
              Back to Staff
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // =====================================================
  // DATA
  // =====================================================

  const stats =
    profile?.stats;

  const salary =
    profile?.salary;

  const active =
    staff.status ===
    "ACTIVE";

  const experience =
    Number(
      staff.experience || 0
    );

  const initial =
    staff.name
      ?.charAt(0)
      ?.toUpperCase() ||
    "S";

  return (
    <SafeAreaView
      style={styles.safe}
    >
      <StatusBar
        barStyle="light-content"
        backgroundColor="#7E243A"
      />

      <ScrollView
        showsVerticalScrollIndicator={
          false
        }
        refreshControl={
          <RefreshControl
            refreshing={
              refreshing
            }
            onRefresh={
              refresh
            }
            colors={[
              "#7E243A",
            ]}
          />
        }
        contentContainerStyle={
          styles.content
        }
      >
        {/* =================================================
            HERO
        ================================================= */}

        <View
          style={styles.hero}
        >
          <Pressable
            style={
              styles.heroBack
            }
            onPress={() =>
              router.back()
            }
          >
            <Text
              style={
                styles.heroBackText
              }
            >
              ‹
            </Text>
          </Pressable>

          <View
            style={
              styles.heroAvatar
            }
          >
            <Text
              style={
                styles.heroAvatarText
              }
            >
              {initial}
            </Text>
          </View>

          <Text
            style={
              styles.heroName
            }
          >
            {staff.name}
          </Text>

          <Text
            style={
              styles.heroSpecialization
            }
          >
            {staff.specialization ||
              "Beauty Professional"}
          </Text>

          <View
            style={[
              styles.heroStatus,
              active
                ? styles.heroActive
                : styles.heroInactive,
            ]}
          >
            <Text
              style={
                styles.heroStatusText
              }
            >
              {active
                ? "ACTIVE"
                : "INACTIVE"}
            </Text>
          </View>
        </View>

        {/* =================================================
            ACTIONS
        ================================================= */}

        <View
          style={styles.actionRow}
        >
          <Pressable
            style={
              styles.editButton
            }
            onPress={() =>
              router.push(
                `/staff/add?id=${staff._id}`
              )
            }
          >
            <Text
              style={
                styles.editText
              }
            >
              Edit Staff
            </Text>
          </Pressable>

          <Pressable
            style={
              styles.deleteButton
            }
            onPress={
              handleDelete
            }
          >
            <Text
              style={
                styles.deleteText
              }
            >
              Delete
            </Text>
          </Pressable>
        </View>

        {/* =================================================
            QUICK STATS
        ================================================= */}

        <View
          style={styles.grid}
        >
          <StatCard
            label="Experience"
            value={`${experience} yr`}
          />

          <StatCard
            label="Services"
            value={String(
              stats
                ?.completedServices ||
                0
            )}
          />

          <StatCard
            label="Clients"
            value={String(
              stats
                ?.totalClients ||
                0
            )}
          />

          <StatCard
            label="Revenue"
            value={money(
              stats
                ?.totalRevenue
            )}
          />
        </View>

        {/* =================================================
            SALARY SETTINGS
        ================================================= */}

        <Section
          title="Salary Settings"
        >
          <InfoRow
            label="Salary Type"
            value={
              staff.salaryType ||
              "MONTHLY"
            }
          />

          <InfoRow
            label="Monthly Salary"
            value={money(
              salary
                ?.monthlySalary ??
                staff.monthlySalary
            )}
          />

          <InfoRow
            label="Basic Salary — 8 Hours"
            value={money(
              salary
                ?.basicSalary8h ??
                staff.basicSalary8h
            )}
          />

          <InfoRow
            label="Overtime / Hour"
            value={money(
              salary
                ?.overtimeRatePerHour ??
                staff.overtimeRatePerHour
            )}
          />

          <InfoRow
            label="Standard Hours"
            value={`${Number(
              salary
                ?.standardWorkingHours ??
                staff.standardWorkingHours ??
                8
            )} hours`}
          />
        </Section>

        {/* =================================================
            THIS MONTH
        ================================================= */}

        <Section
          title="This Month"
        >
          <View
            style={
              styles.summaryGrid
            }
          >
            <SummaryBox
              label="Present"
              value={String(
                summary
                  ?.presentDays ||
                  0
              )}
            />

            <SummaryBox
              label="Absent"
              value={String(
                summary
                  ?.absentDays ||
                  0
              )}
            />

            <SummaryBox
              label="Half Day"
              value={String(
                summary
                  ?.halfDays ||
                  0
              )}
            />

            <SummaryBox
              label="Leave"
              value={String(
                summary
                  ?.leaveDays ||
                  0
              )}
            />
          </View>

          <InfoRow
            label="Worked Hours"
            value={`${Number(
              summary
                ?.totalWorkedHours ||
                0
            ).toFixed(2)} h`}
          />

          <InfoRow
            label="Overtime Hours"
            value={`${Number(
              summary
                ?.totalOvertimeHours ||
                0
            ).toFixed(2)} h`}
          />

          <InfoRow
            label="Basic Salary Earned"
            value={money(
              summary
                ?.basicSalaryEarned
            )}
          />

          <InfoRow
            label="Overtime Salary"
            value={money(
              summary
                ?.overtimeSalary
            )}
          />

          <View
            style={
              styles.totalBox
            }
          >
            <Text
              style={
                styles.totalLabel
              }
            >
              TOTAL SALARY EARNED
            </Text>

            <Text
              style={
                styles.totalValue
              }
            >
              {money(
                summary
                  ?.totalSalaryEarned
              )}
            </Text>
          </View>
        </Section>

        {/* =================================================
            ATTENDANCE HISTORY
        ================================================= */}

       <Section title="Attendance History">

  {/* MONTH HEADER */}
  <View style={styles.calendarHeader}>
    <Pressable
      style={styles.monthArrow}
      onPress={() => changeMonth(-1)}
    >
      <Text style={styles.monthArrowText}>‹</Text>
    </Pressable>

    <Text style={styles.monthTitle}>
      {monthTitle}
    </Text>

    <Pressable
      style={styles.monthArrow}
      onPress={() => changeMonth(1)}
    >
      <Text style={styles.monthArrowText}>›</Text>
    </Pressable>
  </View>

  {/* WEEK DAYS */}
  <View style={styles.calendarWeekRow}>
    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
      <Text key={day} style={styles.calendarWeekText}>
        {day}
      </Text>
    ))}
  </View>

  {/* CALENDAR */}
  <View style={styles.calendarGrid}>
    {calendarCells.map((day, index) => {
      if (!day) {
        return (
          <View
            key={`empty-${index}`}
            style={styles.calendarCell}
          />
        );
      }

      const dateKey = formatDateKey(
        new Date(
          selectedMonth.getFullYear(),
          selectedMonth.getMonth(),
          day
        )
      );

      const record = attendanceByDate[dateKey];
      const isSelected = selectedDate === dateKey;
      const isToday = today === dateKey;
      const status = record?.status;

      const dayStyle =
        status === "PRESENT"
          ? styles.calendarPresent
          : status === "ABSENT"
          ? styles.calendarAbsent
          : status === "HALF_DAY"
          ? styles.calendarHalf
          : status === "LEAVE"
          ? styles.calendarLeave
          : null;

      
return (
  <Pressable
    key={dateKey}
    onPress={() => setSelectedDate(dateKey)}
    style={[
      styles.calendarCell,
      styles.calendarDay,
      dayStyle,
      isSelected && styles.calendarSelected,
      isToday && !isSelected && styles.calendarToday,
    ]}
  >
    <Text
      style={[
        styles.calendarDayText,
        status
          ? styles.calendarMarkedText
          : styles.calendarUnmarkedText,
      ]}
    >
      {day}
    </Text>

    {record ? (
      <View style={styles.calendarDot} />
    ) : null}
  </Pressable>
);

    })}
  </View>

  {/* LEGEND */}
  <View style={styles.calendarLegend}>
    <LegendDot color="#22A06B" label="Present" />
    <LegendDot color="#E05252" label="Absent" />
    <LegendDot color="#E6A23C" label="Half day" />
    <LegendDot color="#8B78C6" label="Leave" />
  </View>

  {/* SELECTED DATE DETAILS */}
  <View style={styles.selectedDayCard}>
    <Text style={styles.selectedDayTitle}>
      {new Date(`${selectedDate}T00:00:00`).toLocaleDateString(
        "en-IN",
        {
          weekday: "long",
          day: "2-digit",
          month: "long",
          year: "numeric",
        }
      )}
    </Text>

    {selectedAttendance ? (
      <>
        <View style={styles.selectedStatusRow}>
          <Text style={styles.selectedStatusLabel}>
            Attendance
          </Text>

          <Text
            style={[
              styles.selectedStatusValue,
              selectedAttendance.status === "PRESENT" && { color: "#168653" },
              selectedAttendance.status === "ABSENT" && { color: "#D64545" },
              selectedAttendance.status === "HALF_DAY" && { color: "#C18420" },
              selectedAttendance.status === "LEAVE" && { color: "#8068B5" },
            ]}
          >
            {selectedAttendance.status.replace("_", " ")}
          </Text>
        </View>

        <View style={styles.selectedTimeGrid}>
          <View style={styles.selectedTimeBox}>
            <Text style={styles.selectedTimeLabel}>
              CHECK IN
            </Text>

            <Text style={styles.selectedTimeValue}>
              {formatTime(selectedAttendance.checkIn)}
            </Text>
          </View>

          <View style={styles.selectedTimeBox}>
            <Text style={styles.selectedTimeLabel}>
              CHECK OUT
            </Text>

            <Text style={styles.selectedTimeValue}>
              {formatTime(selectedAttendance.checkOut)}
            </Text>
          </View>
        </View>

        <View style={styles.selectedStatusRow}>
          <Text style={styles.selectedStatusLabel}>
            Worked Hours
          </Text>

          <Text style={styles.selectedStatusValue}>
            {Number(selectedAttendance.workedHours || 0).toFixed(2)} h
          </Text>
        </View>

        <View style={styles.selectedStatusRow}>
          <Text style={styles.selectedStatusLabel}>
            Overtime
          </Text>

          <Text style={styles.selectedStatusValue}>
            {Number(selectedAttendance.overtimeHours || 0).toFixed(2)} h
          </Text>
        </View>

        <View style={styles.selectedStatusRow}>
          <Text style={styles.selectedStatusLabel}>
            Salary Earned
          </Text>

          <Text style={styles.selectedSalaryValue}>
            {money(
              selectedAttendance.checkOut
                ? selectedAttendance.totalSalaryEarned
                : 0
            )}
          </Text>
        </View>

        {!selectedAttendance.checkOut &&
        selectedAttendance.checkIn ? (
          <Text style={styles.pendingCheckout}>
            Check-out pending — salary will be calculated after check-out.
          </Text>
        ) : null}
      </>
    ) : (
      <Text style={styles.noAttendance}>
        No attendance recorded for this date.
      </Text>
    )}
  </View>
</Section>
        {/* =================================================
            SERVICES & REVENUE
        ================================================= */}

        <Section
          title="Service & Revenue"
        >
          <InfoRow
            label="Total Appointments"
            value={String(
              stats
                ?.totalAppointments ||
                0
            )}
          />

          <InfoRow
            label="Completed Services"
            value={String(
              stats
                ?.completedServices ||
                0
            )}
          />

          <InfoRow
            label="This Month Services"
            value={String(
              stats
                ?.periodCompletedServices ||
                0
            )}
          />

          <InfoRow
            label="Total Bills"
            value={String(
              stats
                ?.totalBills ||
                0
            )}
          />

          <InfoRow
            label="Total Revenue"
            value={money(
              stats
                ?.totalRevenue
            )}
          />

          <InfoRow
            label="This Month Revenue"
            value={money(
              stats
                ?.periodRevenue
            )}
          />

          <InfoRow
            label="Average Service Value"
            value={money(
              stats
                ?.averageServiceValue
            )}
          />

          <InfoRow
            label="Pending Amount"
            value={money(
              stats
                ?.pendingAmount
            )}
          />
        </Section>

        {/* =================================================
            RECENT SERVICES
        ================================================= */}

        <Section
          title="Recent Services"
        >
          {profile
              ?.recentBookings
              ?.length ? (
            profile.recentBookings.map(
              (
                booking: any
              ) => (
                <View
                  key={
                    booking._id
                  }
                  style={
                    styles.bookingRow
                  }
                >
                  <View
                    style={
                      styles.bookingIcon
                    }
                  >
                    <Text
                      style={
                        styles.bookingIconText
                      }
                    >
                      ✓
                    </Text>
                  </View>

                  <View
                    style={
                      styles.bookingInfo
                    }
                  >
                    <Text
                      style={
                        styles.bookingService
                      }
                    >
                      {booking
                        ?.service
                        ?.name ||
                        "Service"}
                    </Text>

                    <Text
                      style={
                        styles.bookingClient
                      }
                    >
                      {booking
                        ?.client
                        ?.name ||
                        "Client"}
                    </Text>

                    <Text
                      style={
                        styles.bookingDate
                      }
                    >
                      {formatDate(
                        booking.bookingDate
                      )}
                    </Text>
                  </View>

                  <Text
                    style={
                      styles.bookingPrice
                    }
                  >
                    {money(
                      booking.price
                    )}
                  </Text>
                </View>
              )
            )
          ) : (
            <Text
              style={
                styles.noAttendance
              }
            >
              No services found.
            </Text>
          )}
        </Section>

        {/* Bottom breathing room: keeps the final section above
            the system gesture area / any bottom navigation. */}
        <View style={{ height: 70 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// =====================================================
// SECTION
// =====================================================

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View
      style={styles.section}
    >
      <Text
        style={
          styles.sectionTitle
        }
      >
        {title}
      </Text>

      {children}
    </View>
  );
}

// =====================================================
// INFO ROW
// =====================================================

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View
      style={styles.infoRow}
    >
      <Text
        style={
          styles.infoLabel
        }
      >
        {label}
      </Text>

      <Text
        style={
          styles.infoValue
        }
      >
        {value}
      </Text>
    </View>
  );
}

// =====================================================
// STAT
// =====================================================

function StatCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View
      style={styles.statCard}
    >
      <Text
        style={
          styles.statValue
        }
      >
        {value}
      </Text>

      <Text
        style={
          styles.statLabel
        }
      >
        {label}
      </Text>
    </View>
  );
}

// =====================================================
// SUMMARY
// =====================================================

function SummaryBox({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View
      style={styles.summaryBox}
    >
      <Text
        style={
          styles.summaryValue
        }
      >
        {value}
      </Text>

      <Text
        style={
          styles.summaryLabel
        }
      >
        {label}
      </Text>
    </View>
  );
}

// =====================================================
// ATTENDANCE ROW
// =====================================================

function AttendanceRow({
  item,
}: {
  item: StylistAttendance;
}) {
  const status =
    item.status;

  return (
    <View
      style={
        styles.attendanceRow
      }
    >
      <View
        style={
          styles.attendanceDate
        }
      >
        <Text
          style={
            styles.attendanceDateText
          }
        >
          {formatDate(
            item.date
          )}
        </Text>
      </View>

      <View
        style={
          styles.attendanceDetails
        }
      >
        <View
          style={
            styles.attendanceTimes
          }
        >
          <Text
            style={
              styles.attendanceTime
            }
          >
            In:{" "}
            {formatTime(
              item.checkIn
            )}
          </Text>

          <Text
            style={
              styles.attendanceTime
            }
          >
            Out:{" "}
            {formatTime(
              item.checkOut
            )}
          </Text>
        </View>

        <Text
          style={
            styles.attendanceHours
          }
        >
          Worked{" "}
          {Number(
            item.workedHours ||
              0
          ).toFixed(2)}
          h
          {"  •  "}
          OT{" "}
          {Number(
            item.overtimeHours ||
              0
          ).toFixed(2)}
          h
        </Text>
      </View>

      <View
        style={[
          styles.attendanceBadge,
          status ===
            "PRESENT" &&
            styles.badgePresent,
          status ===
            "ABSENT" &&
            styles.badgeAbsent,
          status ===
            "HALF_DAY" &&
            styles.badgeHalf,
          status ===
            "LEAVE" &&
            styles.badgeLeave,
        ]}
      >
        <Text
          style={
            styles.attendanceBadgeText
          }
        >
          {status ===
          "HALF_DAY"
            ? "HALF DAY"
            : status}
        </Text>
      </View>
    </View>
  );
}
// =====================================================
// CALENDAR LEGEND
// =====================================================

function LegendDot({
  color,
  label,
}: {
  color: string;
  label: string;
}) {
  return (
    <View style={styles.legendItem}>
      <View
        style={[
          styles.legendColor,
          { backgroundColor: color },
        ]}
      />

      <Text style={styles.legendText}>
        {label}
      </Text>
    </View>
  );
}
// =====================================================
// STYLES
// =====================================================

const styles =
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: "#F7F4F2",
    },

    // Extra bottom space keeps the last card clear of the
    // device gesture area / tab bar.
    content: {
      paddingBottom: 120,
    },

    loader: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "#F7F4F2",
    },

    loadingText: {
      marginTop: 14,
      color: "#7E243A",
      fontSize: 14,
      fontWeight: "600",
    },

    empty: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
      backgroundColor: "#F7F4F2",
    },

    emptyTitle: {
      fontSize: 22,
      fontWeight: "800",
      color: "#30272A",
      marginBottom: 18,
    },

    primaryButton: {
      backgroundColor: "#7E243A",
      borderRadius: 14,
      paddingHorizontal: 25,
      paddingVertical: 14,
      elevation: 3,
      shadowColor: "#7E243A",
      shadowOpacity: 0.16,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 4 },
    },

    primaryButtonText: {
      color: "#FFFFFF",
      fontWeight: "800",
      fontSize: 14,
    },

    hero: {
      backgroundColor: "#7E243A",
      paddingTop: 30,
      paddingBottom: 34,
      paddingHorizontal: 20,
      alignItems: "center",
      borderBottomLeftRadius: 30,
      borderBottomRightRadius: 30,
      overflow: "hidden",
    },

    heroBack: {
      position: "absolute",
      left: 18,
      top: 18,
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: "rgba(255,255,255,0.16)",
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.12)",
    },

    heroBackText: {
      color: "#FFFFFF",
      fontSize: 29,
      lineHeight: 32,
      marginTop: -3,
    },

    heroAvatar: {
      width: 88,
      height: 88,
      borderRadius: 28,
      backgroundColor: "#F7E6EA",
      borderWidth: 4,
      borderColor: "rgba(255,255,255,0.24)",
      alignItems: "center",
      justifyContent: "center",
      marginTop: 12,
    },

    heroAvatarText: {
      color: "#7E243A",
      fontSize: 34,
      fontWeight: "900",
    },

    heroName: {
      marginTop: 14,
      color: "#FFFFFF",
      fontSize: 25,
      fontWeight: "900",
      letterSpacing: 0.2,
    },

    heroSpecialization: {
      marginTop: 5,
      color: "rgba(255,255,255,0.78)",
      fontSize: 14,
      fontWeight: "500",
    },

    heroStatus: {
      marginTop: 13,
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 30,
    },

    heroActive: {
      backgroundColor: "rgba(255,255,255,0.18)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.2)",
    },

    heroInactive: {
      backgroundColor: "rgba(0,0,0,0.18)",
    },

    heroStatusText: {
      color: "#FFFFFF",
      fontSize: 11,
      fontWeight: "900",
      letterSpacing: 1.1,
    },

    actionRow: {
      flexDirection: "row",
      paddingHorizontal: 18,
      paddingTop: 18,
      paddingBottom: 20,
      gap: 12,
    },

    editButton: {
      flex: 1,
      height: 50,
      borderRadius: 15,
      backgroundColor: "#FFFFFF",
      borderWidth: 1,
      borderColor: "#E8D5DA",
      alignItems: "center",
      justifyContent: "center",
      elevation: 2,
      shadowColor: "#4B2631",
      shadowOpacity: 0.05,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
    },

    editText: {
      color: "#7E243A",
      fontWeight: "800",
      fontSize: 14,
    },

    deleteButton: {
      width: 112,
      height: 50,
      borderRadius: 15,
      backgroundColor: "#FCECEF",
      borderWidth: 1,
      borderColor: "#F4D7DE",
      alignItems: "center",
      justifyContent: "center",
    },

    deleteText: {
      color: "#A3314C",
      fontWeight: "800",
      fontSize: 14,
    },

    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
      paddingHorizontal: 18,
      marginBottom: 8,
    },

    statCard: {
      width: "48.2%",
      backgroundColor: "#FFFFFF",
      borderRadius: 18,
      paddingHorizontal: 16,
      paddingVertical: 18,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: "#EEE5E2",
      elevation: 2,
      shadowColor: "#39252B",
      shadowOpacity: 0.045,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
    },

    statValue: {
      fontSize: 22,
      fontWeight: "900",
      color: "#7E243A",
    },

    statLabel: {
      marginTop: 7,
      fontSize: 12,
      color: "#93858A",
      fontWeight: "600",
    },

    section: {
      marginHorizontal: 18,
      marginTop: 5,
      marginBottom: 13,
      backgroundColor: "#FFFFFF",
      borderRadius: 20,
      paddingHorizontal: 17,
      paddingVertical: 18,
      borderWidth: 1,
      borderColor: "#EEE5E2",
      elevation: 2,
      shadowColor: "#39252B",
      shadowOpacity: 0.045,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
    },

    sectionTitle: {
      fontSize: 18,
      fontWeight: "900",
      color: "#30272A",
      marginBottom: 15,
      letterSpacing: 0.1,
    },

    infoRow: {
      minHeight: 48,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      borderBottomWidth: 1,
      borderBottomColor: "#F3EEEC",
      paddingVertical: 7,
      gap: 10,
    },

    infoLabel: {
      flex: 1,
      fontSize: 13,
      color: "#8C7E84",
      fontWeight: "500",
    },

    infoValue: {
      maxWidth: "58%",
      fontSize: 14,
      fontWeight: "800",
      color: "#30272A",
      textAlign: "right",
    },
calendarUnmarkedText: {
  color: "#493D42",
},

calendarMarkedText: {
  color: "#FFFFFF",
},
    summaryGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
      marginBottom: 10,
    },

    summaryBox: {
      width: "48.2%",
      backgroundColor: "#FAF6F5",
      borderRadius: 15,
      paddingHorizontal: 14,
      paddingVertical: 15,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: "#F1E9E6",
    },

    summaryValue: {
      fontSize: 22,
      fontWeight: "900",
      color: "#7E243A",
    },

    summaryLabel: {
      marginTop: 5,
      fontSize: 12,
      color: "#8E8186",
      fontWeight: "600",
    },

    totalBox: {
      marginTop: 17,
      backgroundColor: "#7E243A",
      borderRadius: 17,
      paddingHorizontal: 17,
      paddingVertical: 18,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
    },

    totalLabel: {
      flex: 1,
      color: "rgba(255,255,255,0.78)",
      fontSize: 11,
      fontWeight: "800",
      letterSpacing: 0.8,
    },

    totalValue: {
      color: "#FFFFFF",
      fontSize: 21,
      fontWeight: "900",
    },

    noAttendance: {
      color: "#978A8F",
      fontSize: 14,
      textAlign: "center",
      paddingVertical: 16,
    },

    attendanceRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: "#F1EBE8",
      gap: 5,
    },

    attendanceDate: {
      width: 70,
    },

    attendanceDateText: {
      fontSize: 12,
      fontWeight: "800",
      color: "#30272A",
    },

    attendanceDetails: {
      flex: 1,
      marginLeft: 3,
      minWidth: 0,
    },

    attendanceTimes: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 7,
    },

    attendanceTime: {
      fontSize: 11,
      color: "#74666C",
    },

    attendanceHours: {
      marginTop: 6,
      fontSize: 11,
      color: "#7E243A",
      fontWeight: "800",
    },

    attendanceBadge: {
      paddingHorizontal: 8,
      paddingVertical: 7,
      borderRadius: 9,
      marginLeft: 3,
    },

    badgePresent: {
      backgroundColor: "#E7F5EC",
    },

    badgeAbsent: {
      backgroundColor: "#FCEAEC",
    },

    badgeHalf: {
      backgroundColor: "#FFF3DB",
    },

    badgeLeave: {
      backgroundColor: "#ECE9F9",
    },

    attendanceBadgeText: {
      fontSize: 9,
      fontWeight: "900",
      color: "#5E5157",
    },

    bookingRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: "#F1EBE8",
    },

    bookingIcon: {
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: "#F7E9EC",
      alignItems: "center",
      justifyContent: "center",
    },

    bookingIconText: {
      color: "#7E243A",
      fontWeight: "900",
      fontSize: 17,
    },

    bookingInfo: {
      flex: 1,
      marginLeft: 12,
    },

    bookingService: {
      fontSize: 14,
      fontWeight: "800",
      color: "#30272A",
    },

    bookingClient: {
      marginTop: 4,
      fontSize: 12,
      color: "#84777D",
    },

    bookingDate: {
      marginTop: 4,
      fontSize: 11,
      color: "#A09599",
    },

    bookingPrice: {
      fontSize: 14,
      fontWeight: "900",
      color: "#7E243A",
      marginLeft: 8,
    },

// =====================================================
// CALENDAR HEADER
// =====================================================

calendarHeader: {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  marginBottom: 20,
},

monthArrow: {
  width: 38,
  height: 38,
  borderRadius: 12,
  backgroundColor: "#F8EFF1",
  alignItems: "center",
  justifyContent: "center",
},

monthArrowText: {
  fontSize: 28,
  color: "#7E243A",
  fontWeight: "700",
  marginTop: -4,
},

monthTitle: {
  fontSize: 17,
  fontWeight: "900",
  color: "#30272A",
},

// =====================================================
// WEEK DAYS
// =====================================================

calendarWeekRow: {
  flexDirection: "row",
  marginBottom: 10,
},

calendarWeekText: {
  width: `${100 / 7}%`,
  textAlign: "center",
  color: "#A09599",
  fontSize: 11,
  fontWeight: "800",
},

// =====================================================
// CALENDAR GRID
// =====================================================

calendarGrid: {
  flexDirection: "row",
  flexWrap: "wrap",
},

calendarCell: {
  width: `${100 / 7}%`,
  height: 48,
  alignItems: "center",
  justifyContent: "center",
},

calendarDay: {
  borderRadius: 13,
  marginBottom: 5,
},

calendarDayText: {
  fontSize: 13,
  color: "#493D42",
  fontWeight: "700",
},

calendarMarkedText: {
  color: "#FFFFFF",
},

calendarPresent: {
  backgroundColor: "#22A06B",
},

calendarAbsent: {
  backgroundColor: "#E05252",
},

calendarHalf: {
  backgroundColor: "#E6A23C",
},

calendarLeave: {
  backgroundColor: "#8B78C6",
},

calendarSelected: {
  borderWidth: 2,
  borderColor: "#7E243A",
  transform: [{ scale: 0.94 }],
},

calendarSelectedText: {
  color: "#493D42",
},
calendarToday: {
  borderWidth: 1.5,
  borderColor: "#7E243A",
},

calendarDot: {
  width: 4,
  height: 4,
  borderRadius: 5,
  backgroundColor: "#FFFFFF",
  marginTop: 3,
},

calendarSelectedDot: {
  backgroundColor: "#FFFFFF",
},

// =====================================================
// LEGEND
// =====================================================

calendarLegend: {
  flexDirection: "row",
  flexWrap: "wrap",
  justifyContent: "center",
  gap: 13,
  marginTop: 16,
  marginBottom: 18,
},

legendItem: {
  flexDirection: "row",
  alignItems: "center",
  gap: 5,
},

legendColor: {
  width: 9,
  height: 9,
  borderRadius: 5,
},

legendText: {
  fontSize: 10,
  color: "#82767B",
  fontWeight: "600",
},

// =====================================================
// SELECTED DAY DETAILS
// =====================================================

selectedDayCard: {
  backgroundColor: "#FAF6F5",
  borderRadius: 16,
  padding: 15,
  borderWidth: 1,
  borderColor: "#F0E5E2",
},

selectedDayTitle: {
  fontSize: 15,
  fontWeight: "900",
  color: "#30272A",
  marginBottom: 14,
},

selectedStatusRow: {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  paddingVertical: 10,
  borderBottomWidth: 1,
  borderBottomColor: "#EEE6E3",
},

selectedStatusLabel: {
  fontSize: 12,
  color: "#8C7E84",
  fontWeight: "600",
},

selectedStatusValue: {
  fontSize: 13,
  color: "#30272A",
  fontWeight: "800",
},

selectedSalaryValue: {
  fontSize: 17,
  color: "#168653",
  fontWeight: "900",
},

selectedTimeGrid: {
  flexDirection: "row",
  gap: 10,
  marginBottom: 8,
},

selectedTimeBox: {
  flex: 1,
  backgroundColor: "#FFFFFF",
  borderRadius: 12,
  padding: 13,
  borderWidth: 1,
  borderColor: "#EEE5E2",
},

selectedTimeLabel: {
  fontSize: 9,
  color: "#A09599",
  fontWeight: "900",
  letterSpacing: 0.8,
},

selectedTimeValue: {
  fontSize: 16,
  fontWeight: "900",
  color: "#7E243A",
  marginTop: 7,
},

pendingCheckout: {
  marginTop: 13,
  backgroundColor: "#FFF3DB",
  color: "#A66B13",
  fontSize: 11,
  fontWeight: "700",
  padding: 11,
  borderRadius: 10,
  overflow: "hidden",
},

  });