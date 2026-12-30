
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Asset } from "expo-asset";
import * as FileSystem from "expo-file-system/legacy";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { fetch as expoFetch } from "expo/fetch";
import { File } from "expo-file-system";

import API_URL from "../../src/config/api";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type Service = {
  _id: string;
  name: string;
  serviceGroup?: string;
  category?: string;
  price: number;
  duration: number;
  description?: string;
  image?: {
    url?: string;
    publicId?: string;
  };
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
};

type ServicesResponse = {
  success: boolean;
  services?: Service[];
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
  pagination?: {
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
    hasNextPage?: boolean;
    hasPreviousPage?: boolean;
  };
  message?: string;
};

type BulkUploadResponse = {
  success: boolean;
  message?: string;
  totalRows?: number;
  created?: number;
  duplicates?: number;
  failed?: number;
  services?: Service[];
  duplicateRows?: Array<{
    row: number;
    name: string;
    serviceGroup?: string;
    reason?: string;
  }>;
  failedRows?: Array<{
    row: number;
    name?: string;
    serviceGroup?: string;
    reason?: string;
  }>;
};

type RootState = {
  auth?: {
    token?: string | null;
  };
};

type ServiceGroup = {
  groupName: string;
  groupServices: Service[];
};

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getCategoryIcon = (category?: string) => {
  const value = String(category || "").toLowerCase();

  if (
    value.includes("hair") ||
    value.includes("cut") ||
    value.includes("color")
  ) return "✂";

  if (
    value.includes("skin") ||
    value.includes("facial") ||
    value.includes("face")
  ) return "✧";

  if (
    value.includes("nail") ||
    value.includes("manicure") ||
    value.includes("pedicure")
  ) return "♡";

  if (
    value.includes("spa") ||
    value.includes("massage")
  ) return "✦";

  if (
    value.includes("groom") ||
    value.includes("beard")
  ) return "◈";

  return "✦";
};

const formatPrice = (price: number) => {
  const numericPrice = Number(price);

  if (!Number.isFinite(numericPrice)) {
    return "₹0";
  }

  return `₹${numericPrice.toLocaleString("en-IN")}`;
};

const formatDuration = (duration: number) => {
  const numericDuration = Number(duration);

  if (!Number.isFinite(numericDuration)) {
    return "30 min";
  }

  if (numericDuration >= 60) {
    const hours = Math.floor(numericDuration / 60);
    const minutes = numericDuration % 60;

    return minutes === 0
      ? `${hours} hr`
      : `${hours} hr ${minutes} min`;
  }

  return `${numericDuration} min`;
};

const getGroupName = (service: Service) => {
  return String(service.serviceGroup || "").trim() || "General";
};

// --------------------------------------------------
// MAIN SCREEN
// --------------------------------------------------

export default function ServicesScreen() {
  const { width } = useWindowDimensions();

  const token = useSelector(
    (state: RootState) => state.auth?.token
  );

  // Responsive breakpoints: phone, tablet, laptop and large desktop
  const isSmallPhone = width < 360;
  const isPhone = width < 600;
  const isTablet = width >= 600 && width < 1024;
  const isDesktop = width >= 1024;
  const isLargeDesktop = width >= 1440;

  // Keep typography comfortable on larger screens without over-scaling.
  const scale = Math.min(Math.max(width / 390, 0.88), 1.2);

  const size = (value: number) =>
    Math.round(value * scale);

  const horizontalPadding = isSmallPhone
    ? 12
    : isPhone
    ? 16
    : isTablet
    ? 28
    : isLargeDesktop
    ? 40
    : 32;

  // On desktop, use the available width up to a readable content limit.
  const maxContentWidth = isDesktop
    ? isLargeDesktop ? 1500 : 1280
    : width;

  // States
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  // --------------------------------------------------
  // FETCH SERVICES
  // --------------------------------------------------

  const fetchServices = useCallback(async () => {
    try {
      setError("");

      if (!token) {
        setServices([]);
        setError("Authentication token missing");
        return;
      }

      const url =
        `${API_URL}/services` +
        "?status=active&page=1&limit=100";

      console.log("FETCH SERVICES URL:", url);

      const response = await fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      const rawText = await response.text();

      let data: ServicesResponse;

      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(
          `Invalid server response (${response.status})`
        );
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
          `Failed to fetch services (${response.status})`
        );
      }

      const serverServices = Array.isArray(data.services)
        ? data.services
        : [];

      setServices(serverServices);
      setError("");

    } catch (err: any) {
      console.log("FETCH SERVICES ERROR:", err);

      setServices([]);

      setError(
        err?.message || "Unable to connect to server"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      fetchServices();
    }, [fetchServices])
  );

  // --------------------------------------------------
  // REFRESH
  // --------------------------------------------------

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchServices();
  };

  // --------------------------------------------------
  // NAVIGATION
  // --------------------------------------------------

  const openAddService = () => {
    router.push("/services/add-service");
  };

  const handleServicePress = (service: Service) => {
    if (!service?._id) {
      Alert.alert("Error", "Service ID is missing");
      return;
    }

    router.push({
      pathname: "/services/[id]",
      params: { id: service._id },
    });
  };

  const handleEditService = (service: Service) => {
    if (!service?._id) {
      Alert.alert("Error", "Service ID is missing");
      return;
    }

    router.push({
      pathname: "/services/edit-service",
      params: { id: service._id },
    });
  };

  // --------------------------------------------------
  // DOWNLOAD SERVICE SAMPLE
  // --------------------------------------------------

  const handleDownloadServiceSample = async () => {
    try {
      const asset = Asset.fromModule(
        require("../../assets/salon_services_test.xlsx")
      );

      await asset.downloadAsync();

      const sourceUri = asset.localUri || asset.uri;

      if (!sourceUri) {
        throw new Error(
          "Service sample Excel file not found."
        );
      }

      const permission =
        await FileSystem.StorageAccessFramework
          .requestDirectoryPermissionsAsync();

      if (!permission.granted) return;

      const destinationUri =
        await FileSystem.StorageAccessFramework.createFileAsync(
          permission.directoryUri,
          "salon_services_test.xlsx",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );

      const base64 = await FileSystem.readAsStringAsync(
        sourceUri,
        {
          encoding: FileSystem.EncodingType.Base64,
        }
      );

      await FileSystem.writeAsStringAsync(
        destinationUri,
        base64,
        {
          encoding: FileSystem.EncodingType.Base64,
        }
      );

      Alert.alert(
        "Download Complete",
        "Service sample Excel file saved successfully."
      );

    } catch (err: any) {
      console.log("SERVICE SAMPLE DOWNLOAD ERROR:", err);

      Alert.alert(
        "Download Failed",
        err?.message ||
        "Unable to download service sample."
      );
    }
  };

  // --------------------------------------------------
  // BULK UPLOAD
  // --------------------------------------------------

  const handleBulkUpload = async () => {
    if (!token) {
      Alert.alert(
        "Authentication Error",
        "Please login again and try."
      );
      return;
    }

    if (uploading) return;

    try {
      const result = await File.pickFileAsync({
        multipleFiles: false,
        mimeTypes: [
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "application/vnd.ms-excel",
          "text/csv",
          "text/comma-separated-values",
        ],
      });

      if (result.canceled) return;

      const file = result.result;

      if (!file) {
        Alert.alert(
          "File Error",
          "Unable to select the Excel file."
        );
        return;
      }

      const uriFileName =
        file.uri
          ?.split("/")
          ?.pop()
          ?.split("?")[0] || "";

      const fileName =
        file.name ||
        uriFileName ||
        `services-${Date.now()}.xlsx`;

      let extension =
        fileName
          .split(".")
          .pop()
          ?.toLowerCase()
          .trim() || "";

      const validExtensions = ["xlsx", "xls", "csv"];

      if (!validExtensions.includes(extension)) {
        const uriExtension =
          uriFileName
            .split(".")
            .pop()
            ?.toLowerCase()
            .trim() || "";

        if (validExtensions.includes(uriExtension)) {
          extension = uriExtension;
        }
      }

      if (!validExtensions.includes(extension)) {
        const mimeType = String(file.type || "").toLowerCase();

        if (
          mimeType.includes("spreadsheetml.sheet")
        ) {
          extension = "xlsx";
        } else if (
          mimeType.includes("application/vnd.ms-excel")
        ) {
          extension = "xls";
        } else if (
          mimeType.includes("text/csv") ||
          mimeType.includes("csv")
        ) {
          extension = "csv";
        }
      }

      if (!validExtensions.includes(extension)) {
        Alert.alert(
          "Invalid File",
          "Please select an Excel (.xlsx/.xls) or CSV file."
        );
        return;
      }

      setUploading(true);

      const formData = new FormData();

      formData.append("file", file as any);

      const response = await expoFetch(
        `${API_URL}/services/bulk-upload`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          body: formData,
        }
      );

      const rawText = await response.text();

      let data: BulkUploadResponse;

      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(
          `Invalid server response (${response.status})`
        );
      }

      if (
        response.status < 200 ||
        response.status >= 300 ||
        !data.success
      ) {
        throw new Error(
          data.message ||
          `Upload failed (${response.status})`
        );
      }

      const created = Number(data.created || 0);
      const duplicates = Number(data.duplicates || 0);
      const failed = Number(data.failed || 0);
      const totalRows = Number(data.totalRows || 0);

      let message =
        `Total rows: ${totalRows}\n\n` +
        `Created: ${created}\n` +
        `Duplicates: ${duplicates}\n` +
        `Failed: ${failed}`;

      if (
        Array.isArray(data.duplicateRows) &&
        data.duplicateRows.length > 0
      ) {
        const duplicatePreview =
          data.duplicateRows
            .slice(0, 5)
            .map(
              (item) =>
                `Row ${item.row}: ${
                  item.name || "Unknown"
                } - ${
                  item.reason || "Duplicate"
                }`
            )
            .join("\n");

        message +=
          `\n\nDuplicate rows:\n${duplicatePreview}`;

        if (data.duplicateRows.length > 5) {
          message +=
            `\n...and ${data.duplicateRows.length - 5} more`;
        }
      }

      if (
        Array.isArray(data.failedRows) &&
        data.failedRows.length > 0
      ) {
        const failedPreview =
          data.failedRows
            .slice(0, 5)
            .map(
              (item) =>
                `Row ${item.row}: ${
                  item.name || "Unknown"
                } - ${
                  item.reason || "Invalid data"
                }`
            )
            .join("\n");

        message += `\n\nFailed rows:\n${failedPreview}`;

        if (data.failedRows.length > 5) {
          message +=
            `\n...and ${data.failedRows.length - 5} more`;
        }
      }

      Alert.alert(
        "Service Import Completed",
        message,
        [
          {
            text: "OK",
            onPress: () => fetchServices(),
          },
        ]
      );

      await fetchServices();

    } catch (err: any) {
      console.log("BULK UPLOAD ERROR:", err);

      Alert.alert(
        "Upload Failed",
        err?.message ||
        "Unable to upload services file."
      );
    } finally {
      setUploading(false);
    }
  };

  // --------------------------------------------------
  // GROUP SERVICES
  // --------------------------------------------------

  const groupedServices = useMemo(() => {
    const groups: Record<string, Service[]> = {};

    services.forEach((service) => {
      const groupName = getGroupName(service);

      if (!groups[groupName]) {
        groups[groupName] = [];
      }

      groups[groupName].push(service);
    });

    return Object.entries(groups).map(
      ([groupName, groupServices]) => ({
        groupName,
        groupServices,
      })
    );
  }, [services]);

  // --------------------------------------------------
  // SERVICE CARD
  // --------------------------------------------------

  const renderService = ({ item }: { item: Service }) => {
    return (
      <Pressable
        style={({ pressed }) => [
          styles.serviceCard,
          {
            padding: isSmallPhone ? 9 : 12,
            minHeight: isSmallPhone ? 80 : 91,
            borderRadius: size(17),
          },
          pressed && styles.serviceCardPressed,
        ]}
        onPress={() => handleServicePress(item)}
      >
        {/* SERVICE ICON */}

        <View
          style={[
            styles.serviceIconBox,
            {
              width: isSmallPhone ? 42 : 52,
              height: isSmallPhone ? 42 : 52,
              borderRadius: isSmallPhone ? 13 : 16,
            },
          ]}
        >
          <Text
            style={[
              styles.serviceIcon,
              {
                fontSize: isSmallPhone ? 19 : 23,
              },
            ]}
          >
            {getCategoryIcon(item.category)}
          </Text>
        </View>

        {/* SERVICE INFORMATION */}

        <View
          style={[
            styles.serviceInfo,
            {
              paddingLeft: isSmallPhone ? 8 : 11,
            },
          ]}
        >
          <Text
            style={[
              styles.serviceName,
              {
                fontSize: isSmallPhone ? 14 : 16,
              },
            ]}
            numberOfLines={2}
          >
            {item.name}
          </Text>

          <Text
            style={[
              styles.serviceCategory,
              {
                fontSize: isSmallPhone ? 11 : 13,
              },
            ]}
            numberOfLines={1}
          >
            {item.category || "General"}
          </Text>

          <View style={styles.metaRow}>
            <Text style={styles.durationIcon}>◷</Text>

            <Text
              style={[
                styles.durationText,
                {
                  fontSize: isSmallPhone ? 11 : 13,
                },
              ]}
            >
              {formatDuration(item.duration)}
            </Text>

            {item.isActive && (
              <View style={styles.activeBadge}>
                <View style={styles.activeDot} />

                <Text
                  style={[
                    styles.activeText,
                    {
                      fontSize: isSmallPhone ? 9 : 11,
                    },
                  ]}
                >
                  Active
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* PRICE AND EDIT */}

        <View style={styles.priceContainer}>
          <Text
            style={[
              styles.price,
              {
                fontSize: isSmallPhone ? 13 : 16,
              },
            ]}
            numberOfLines={1}
          >
            {formatPrice(item.price)}
          </Text>

          <Pressable
            style={[
              styles.editButton,
              {
                paddingHorizontal: isSmallPhone ? 7 : 10,
                height: isSmallPhone ? 25 : 28,
              },
            ]}
            onPress={(event) => {
              event.stopPropagation();
              handleEditService(item);
            }}
          >
            <Text
              style={[
                styles.editButtonText,
                {
                  fontSize: isSmallPhone ? 11 : 13,
                },
              ]}
            >
              Edit
            </Text>
          </Pressable>
        </View>
      </Pressable>
    );
  };

  // --------------------------------------------------
  // SERVICE GROUP
  // --------------------------------------------------

  const renderGroup = ({
    groupName,
    groupServices,
  }: ServiceGroup) => {
    return (
      <View
        key={groupName}
        style={styles.groupContainer}
      >
        <View
          style={[
            styles.groupHeader,
            {
              paddingHorizontal: isSmallPhone ? 9 : 12,
            },
          ]}
        >
          <View style={styles.groupHeaderLeft}>
            <View
              style={[
                styles.groupIconBox,
                {
                  width: isSmallPhone ? 32 : 36,
                  height: isSmallPhone ? 32 : 36,
                },
              ]}
            >
              <Text style={styles.groupIcon}>✦</Text>
            </View>

            <View style={styles.groupTitleBox}>
              <Text
                style={[
                  styles.groupTitle,
                  {
                    fontSize: isSmallPhone ? 14 : 16,
                  },
                ]}
                numberOfLines={1}
              >
                {groupName}
              </Text>

              <Text style={styles.groupSubtitle}>
                {groupServices.length}{" "}
                {groupServices.length === 1
                  ? "service"
                  : "services"}
              </Text>
            </View>
          </View>

          <View style={styles.groupCountBadge}>
            <Text style={styles.groupCountText}>
              {groupServices.length}
            </Text>
          </View>
        </View>

        {groupServices.map((service) => (
          <View key={service._id}>
            {renderService({ item: service })}
          </View>
        ))}
      </View>
    );
  };

  // --------------------------------------------------
  // EMPTY STATE
  // --------------------------------------------------

  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.centerBox}>
          <ActivityIndicator
            size="large"
            color="#70243A"
          />

          <Text style={styles.loadingText}>
            Loading services...
          </Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIconBox}>
            <Text style={styles.emptyIcon}>!</Text>
          </View>

          <Text style={styles.emptyTitle}>
            Unable to load services
          </Text>

          <Text style={styles.emptySubtitle}>
            {error}
          </Text>

          <Pressable
            style={styles.retryButton}
            onPress={fetchServices}
          >
            <Text style={styles.retryText}>
              Try Again
            </Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={styles.emptyCard}>
        <View style={styles.emptyIconBox}>
          <Text style={styles.emptyIcon}>✦</Text>
        </View>

        <Text style={styles.emptyTitle}>
          No services yet
        </Text>

        <Text style={styles.emptySubtitle}>
          Add your first salon service{"\n"}
          or import your complete{"\n"}
          service menu from Excel.
        </Text>

        <View style={styles.emptyActions}>
          <Pressable
            style={styles.retryButton}
            onPress={openAddService}
          >
            <Text style={styles.retryText}>
              Add Service
            </Text>
          </Pressable>

          <Pressable
            style={styles.secondaryButton}
            onPress={handleBulkUpload}
          >
            <Text style={styles.secondaryButtonText}>
              Import Excel
            </Text>
          </Pressable>
        </View>
      </View>
    );
  };

  // --------------------------------------------------
  // HEADER BUTTON
  // --------------------------------------------------

  const renderHeaderButton = (
    title: string,
    icon: string,
    onPress: () => void,
    primary = false,
    disabled = false
  ) => (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.headerButton,
        primary
          ? styles.addButton
          : styles.importButton,
        {
          minHeight: isSmallPhone ? 37 : 42,
          paddingHorizontal: isSmallPhone ? 8 : 11,
        },
        pressed && styles.buttonPressed,
        disabled && styles.disabledButton,
      ]}
    >
      {disabled && title === "Importing" ? (
        <ActivityIndicator
          size="small"
          color="#70243A"
        />
      ) : (
        <Text
          style={[
            primary ? styles.addIcon : styles.importIcon,
            {
              fontSize: isSmallPhone ? 15 : 18,
            },
          ]}
        >
          {icon}
        </Text>
      )}

      <Text
        style={[
          primary ? styles.addText : styles.importText,
          {
            fontSize: isSmallPhone ? 10 : 12,
          },
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );

  // --------------------------------------------------
  // MAIN UI
  // --------------------------------------------------

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <SafeAreaView
        style={[
          styles.safeArea,
          {
            width: "100%",
            maxWidth: maxContentWidth,
            alignSelf: "center",
          },
        ]}
        edges={["top", "bottom"]}
      >
        {/* HEADER */}

        <View
          style={[
            styles.header,
            {
              paddingHorizontal: horizontalPadding,
              paddingTop: isSmallPhone ? 7 : 12,
            },
          ]}
        >
          <View style={styles.headerLeft}>
            <Text
              style={[
                styles.title,
                {
                  fontSize: size(25),
                },
              ]}
            >
              Services
            </Text>

            <Text
              style={[
                styles.subtitle,
                {
                  fontSize: isSmallPhone ? 12 : 14,
                },
              ]}
            >
              Manage your salon services
            </Text>
          </View>

          <View
            style={[
              styles.headerActions,
              {
                gap: isSmallPhone ? 5 : 7,
              },
            ]}
          >
            {renderHeaderButton(
              "Sample",
              "↓",
              handleDownloadServiceSample
            )}

            {renderHeaderButton(
              uploading ? "Importing" : "Import",
              "⇧",
              handleBulkUpload,
              false,
              uploading
            )}

            {renderHeaderButton(
              "Add",
              "+",
              openAddService,
              true
            )}
          </View>
        </View>

        {/* SERVICES LIST */}

        <FlatList
          style={styles.flatList}
          data={groupedServices}
          keyExtractor={(item) =>
            `group-${item.groupName}`
          }
          renderItem={({ item }) => renderGroup(item)}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor="#70243A"
              colors={["#70243A"]}
            />
          }
          contentContainerStyle={[
            styles.content,
            {
              paddingHorizontal: horizontalPadding,
              paddingTop: isSmallPhone ? 12 : isDesktop ? 24 : 17,
              paddingBottom: isDesktop ? 32 : 15,
            },
            services.length === 0 &&
              styles.emptyListContent,
          ]}
          ListHeaderComponent={
            services.length > 0 ? (
              <>
                {/* SUMMARY CARD */}

                <View
                  style={[
                    styles.summaryCard,
                    {
                      padding: isSmallPhone ? 11 : 16,
                      minHeight: isSmallPhone ? 80 : 94,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.summaryIconBox,
                      {
                        width: isSmallPhone ? 40 : 50,
                        height: isSmallPhone ? 40 : 50,
                      },
                    ]}
                  >
                    <Text style={styles.summaryIcon}>
                      ✦
                    </Text>
                  </View>

                  <View style={styles.summaryInfo}>
                    <Text
                      style={[
                        styles.summaryNumber,
                        {
                          fontSize: isSmallPhone ? 18 : 22,
                        },
                      ]}
                    >
                      {services.length}
                    </Text>

                    <Text
                      style={[
                        styles.summaryLabel,
                        {
                          fontSize: isSmallPhone ? 9 : 11,
                        },
                      ]}
                    >
                      ACTIVE SERVICES
                    </Text>
                  </View>

                  <View style={styles.summaryDivider} />

                  <View style={styles.summaryInfo}>
                    <Text
                      style={[
                        styles.summaryNumber,
                        {
                          fontSize: isSmallPhone ? 18 : 22,
                        },
                      ]}
                    >
                      {groupedServices.length}
                    </Text>

                    <Text
                      style={[
                        styles.summaryLabel,
                        {
                          fontSize: isSmallPhone ? 9 : 11,
                        },
                      ]}
                    >
                      SERVICE GROUPS
                    </Text>
                  </View>
                </View>

                {/* SECTION HEADER */}

                <View style={styles.sectionHeader}>
                  <View style={styles.sectionTextBox}>
                    <Text
                      style={[
                        styles.sectionTitle,
                        {
                          fontSize: size(22),
                        },
                      ]}
                    >
                      Your Services
                    </Text>

                    <Text style={styles.sectionSubtitle}>
                      Services organized by service group
                    </Text>
                  </View>

                  <View style={styles.countBadge}>
                    <Text style={styles.countText}>
                      {services.length}
                    </Text>
                  </View>
                </View>
              </>
            ) : null
          }
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={
            <View style={styles.bottomSpace} />
          }
        />
      </SafeAreaView>
    </View>
  );
}

// --------------------------------------------------
// RESPONSIVE STYLES
// --------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FCF7F4",
  },

  safeArea: {
    flex: 1,
    width: "100%",
    alignSelf: "center",
  },

  flatList: {
    flex: 1,
  },

  // HEADER

  header: {
    width: "100%",
    minHeight: 90,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F0E5E2",
  },

  headerLeft: {
    flex: 1,
    minWidth: 90,
  },

  title: {
    color: "#602032",
    fontWeight: "700",
    fontFamily: "serif",
  },

  subtitle: {
    color: "#9B8E91",
    marginTop: 3,
  },

  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    maxWidth: "100%",
  },

  headerButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderRadius: 13,
    borderWidth: 1,
  },

  importButton: {
    backgroundColor: "#F2E3E0",
    borderColor: "#F2E3E0",
  },

  importIcon: {
    color: "#70243A",
    fontWeight: "800",
  },

  importText: {
    color: "#70243A",
    fontWeight: "800",
  },

  addButton: {
    backgroundColor: "#70243A",
    borderColor: "#70243A",
  },

  addIcon: {
    color: "#FFFFFF",
    fontWeight: "800",
  },

  addText: {
    color: "#FFFFFF",
    fontWeight: "800",
  },

  disabledButton: {
    opacity: 0.65,
  },

  buttonPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.97 }],
  },

  // CONTENT

  content: {
    width: "100%",
    paddingBottom: 15,
  },

  emptyListContent: {
    flexGrow: 1,
  },

  // SUMMARY

  summaryCard: {
    borderRadius: 21,
    backgroundColor: "#70243A",
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 21,
  },

  summaryIconBox: {
    borderRadius: 16,
    backgroundColor: "#F0D9D7",
    alignItems: "center",
    justifyContent: "center",
  },

  summaryIcon: {
    color: "#76253A",
    fontSize: 22,
  },

  summaryInfo: {
    flex: 1,
    paddingLeft: 10,
    minWidth: 0,
  },

  summaryNumber: {
    color: "#FFFFFF",
    fontWeight: "800",
  },

  summaryLabel: {
    color: "#EBD4D5",
    marginTop: 3,
    fontWeight: "600",
  },

  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: "#A66575",
    marginHorizontal: 9,
  },

  // SECTION

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  sectionTextBox: {
    flex: 1,
    minWidth: 0,
  },

  sectionTitle: {
    color: "#33292C",
    fontFamily: "serif",
    fontWeight: "600",
  },

  sectionSubtitle: {
    color: "#9B8E91",
    fontSize: 12,
    marginTop: 3,
  },

  countBadge: {
    minWidth: 29,
    height: 26,
    paddingHorizontal: 8,
    borderRadius: 9,
    backgroundColor: "#F2E3E0",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },

  countText: {
    color: "#76253A",
    fontSize: 13,
    fontWeight: "800",
  },

  // GROUP

  groupContainer: {
    marginBottom: 15,
  },

  groupHeader: {
    minHeight: 55,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: "#F2E3E0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },

  groupHeaderLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
  },

  groupIconBox: {
    borderRadius: 11,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },

  groupIcon: {
    color: "#76253A",
    fontSize: 18,
  },

  groupTitleBox: {
    flex: 1,
    paddingLeft: 9,
    minWidth: 0,
  },

  groupTitle: {
    color: "#602032",
    fontWeight: "800",
  },

  groupSubtitle: {
    color: "#9A8C90",
    fontSize: 11,
    marginTop: 2,
  },

  groupCountBadge: {
    minWidth: 27,
    height: 25,
    paddingHorizontal: 7,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },

  groupCountText: {
    color: "#76253A",
    fontSize: 12,
    fontWeight: "800",
  },

  // SERVICE CARD

  serviceCard: {
    borderRadius: 17,
    marginBottom: 8,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#F0E5E2",
    flexDirection: "row",
    alignItems: "center",
  },

  serviceCardPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.99 }],
  },

  serviceIconBox: {
    backgroundColor: "#F8E9E6",
    alignItems: "center",
    justifyContent: "center",
  },

  serviceIcon: {
    color: "#76253A",
  },

  serviceInfo: {
    flex: 1,
    minWidth: 0,
  },

  serviceName: {
    color: "#342A2D",
    fontWeight: "800",
  },

  serviceCategory: {
    color: "#9A8C90",
    marginTop: 3,
  },

  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 7,
    flexWrap: "wrap",
  },

  durationIcon: {
    color: "#9C8E91",
    fontSize: 13,
  },

  durationText: {
    color: "#8E8084",
    marginLeft: 3,
  },

  activeBadge: {
    marginLeft: 7,
    paddingHorizontal: 5,
    paddingVertical: 3,
    borderRadius: 7,
    backgroundColor: "#F2F8F2",
    flexDirection: "row",
    alignItems: "center",
  },

  activeDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#5B9A67",
    marginRight: 4,
  },

  activeText: {
    color: "#5C8864",
    fontWeight: "800",
  },

  priceContainer: {
    alignItems: "flex-end",
    justifyContent: "center",
    paddingLeft: 4,
    flexShrink: 0,
  },

  price: {
    color: "#70243A",
    fontWeight: "900",
  },

  editButton: {
    marginTop: 6,
    borderRadius: 8,
    backgroundColor: "#F2E3E0",
    alignItems: "center",
    justifyContent: "center",
  },

  editButtonText: {
    color: "#76253A",
    fontWeight: "800",
  },

  // LOADING

  centerBox: {
    flex: 1,
    minHeight: 250,
    alignItems: "center",
    justifyContent: "center",
  },

  loadingText: {
    color: "#8E8084",
    fontSize: 14,
    marginTop: 10,
  },

  // EMPTY STATE

  emptyCard: {
    flex: 1,
    minHeight: 280,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#F0E5E2",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },

  emptyIconBox: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: "#F8E9E6",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },

  emptyIcon: {
    color: "#76253A",
    fontSize: 28,
    fontWeight: "800",
  },

  emptyTitle: {
    color: "#342A2D",
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
  },

  emptySubtitle: {
    color: "#9A8C90",
    fontSize: 13,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
  },

  emptyActions: {
    alignItems: "center",
  },

  retryButton: {
    marginTop: 17,
    minWidth: 110,
    minHeight: 40,
    borderRadius: 12,
    backgroundColor: "#70243A",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },

  retryText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },

  secondaryButton: {
    marginTop: 9,
    minWidth: 110,
    minHeight: 40,
    borderRadius: 12,
    backgroundColor: "#F2E3E0",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },

  secondaryButtonText: {
    color: "#76253A",
    fontSize: 13,
    fontWeight: "800",
  },

  bottomSpace: {
    height: 25,
  },
});
