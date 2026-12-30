
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";

import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useDispatch, useSelector } from "react-redux";
import { Asset } from "expo-asset";
import * as FileSystem from "expo-file-system/legacy";

import {
  fetchClients,
  clearClientError,
  bulkImportClients,
} from "../../src/features/clients/clientsSlice";

type Client = {
  _id: string;
  name?: string;
  phone?: string;
  email?: string;
  gender?: string;
  address?: string;
  isActive?: boolean;
  profileImage?: {
    url?: string;
    publicId?: string;
  };
};

type Pagination = {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
};

type ClientsState = {
  clients?: Client[];
  pagination?: Pagination;
  loading?: boolean;
  error?: string | null;
  total?: number;
  page?: number;
  pages?: number;
};

type RootState = {
  clients: ClientsState;
  auth: {
    token: string | null;
  };
};

export default function ClientsScreen() {
  const dispatch = useDispatch<any>();
  const { width } = useWindowDimensions();

  // Responsive breakpoints
  const isSmallPhone = width < 360;
  const isPhone = width < 600;
  const isTablet = width >= 600 && width < 1024;
  const isDesktop = width >= 1024;
  const isLargeDesktop = width >= 1440;

  // Responsive layout
  const horizontalPadding = isSmallPhone
    ? 12
    : isPhone
    ? 16
    : isTablet
    ? 28
    : isLargeDesktop
    ? 40
    : 32;

  const contentMaxWidth = isLargeDesktop ? 1440 : 1200;
  const numColumns = isDesktop ? 2 : 1;

  const clientsState = useSelector(
    (state: RootState) => state.clients
  );

  const token = useSelector(
    (state: RootState) => state.auth.token
  );

  const clients = Array.isArray(clientsState?.clients)
    ? clientsState.clients
    : [];

  const pagination = clientsState?.pagination || {
    total: clientsState?.total,
    page: clientsState?.page,
    totalPages: clientsState?.pages,
  };

  const loading = Boolean(clientsState?.loading);
  const error = clientsState?.error || null;

  const totalClients =
    typeof pagination.total === "number"
      ? pagination.total
      : clients.length;

  const currentPage =
    typeof pagination.page === "number"
      ? pagination.page
      : 1;

  const totalPages =
    typeof pagination.totalPages === "number" &&
    pagination.totalPages > 0
      ? pagination.totalPages
      : 1;

  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [bulkImporting, setBulkImporting] = useState(false);

  // Fetch clients
  const loadClients = useCallback(
    async (searchText = "", page = 1) => {
      if (!token) return;

      try {
        await dispatch(
          fetchClients({
            token,
            search: searchText,
            page,
            limit: 20,
          })
        );
      } catch (err) {
        console.log("LOAD CLIENTS ERROR:", err);
      }
    },
    [dispatch, token]
  );

  useFocusEffect(
    useCallback(() => {
      if (token) {
        loadClients(search.trim(), 1);
      }
    }, [token, loadClients])
  );

  // Refresh
  const handleRefresh = async () => {
    if (!token) return;

    setRefreshing(true);

    try {
      await loadClients(search.trim(), 1);
    } finally {
      setRefreshing(false);
    }
  };

  // Search
  const handleSearch = () => {
    loadClients(search.trim(), 1);
  };

  const clearSearch = () => {
    setSearch("");
    loadClients("", 1);
  };

  // Bulk import
  const handleBulkImport = async () => {
    if (bulkImporting) return;

    setBulkImporting(true);

    try {
      const result = await dispatch(bulkImportClients());

      if (bulkImportClients.fulfilled.match(result)) {
        const payload = result.payload || {};
        const summary = payload.summary || {};

        const imported =
          summary.imported ??
          payload.imported ??
          payload.created ??
          0;

        const skipped =
          summary.skipped ??
          payload.skipped ??
          payload.duplicates ??
          0;

        const totalRows =
          summary.totalRows ??
          payload.totalRows ??
          imported + skipped;

        Alert.alert(
          "Bulk Import Complete",
          `Total rows: ${totalRows}\nImported: ${imported}\nSkipped: ${skipped}`,
          [
            {
              text: "OK",
              onPress: () => loadClients(search.trim(), 1),
            },
          ]
        );
      } else {
        const message =
          result.payload ||
          result.error?.message ||
          "Unable to import clients.";

        if (message !== "FILE_PICKER_CANCELLED") {
          Alert.alert("Bulk Import Failed", String(message));
        }
      }
    } catch (err: any) {
      Alert.alert(
        "Bulk Import Failed",
        err?.message || "Unable to import clients."
      );
    } finally {
      setBulkImporting(false);
    }
  };

  // Download sample Excel
  const handleDownloadSample = async () => {
    try {
      const asset = Asset.fromModule(
        require("../../assets/clients_bulk_upload_sample.xlsx")
      );

      await asset.downloadAsync();

      const sourceUri = asset.localUri || asset.uri;

      if (!sourceUri) {
        throw new Error("Sample Excel file not found.");
      }

      const permission =
        await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();

      if (!permission.granted) return;

      const fileUri =
        await FileSystem.StorageAccessFramework.createFileAsync(
          permission.directoryUri,
          "clients_bulk_upload_sample.xlsx",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );

      const base64 = await FileSystem.readAsStringAsync(
        sourceUri,
        {
          encoding: FileSystem.EncodingType.Base64,
        }
      );

      await FileSystem.writeAsStringAsync(fileUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      Alert.alert(
        "Download Complete",
        "Sample Excel file successfully saved."
      );
    } catch (error: any) {
      console.log("SAMPLE EXCEL DOWNLOAD ERROR:", error);

      Alert.alert(
        "Download Failed",
        error?.message || "Unable to save sample Excel."
      );
    }
  };

  // Error handling
  useEffect(() => {
    if (!error) return;

    Alert.alert("Error", error);
    dispatch(clearClientError());
  }, [error, dispatch]);

  // Initials
  const getInitials = (name?: string) => {
    if (!name?.trim()) return "CL";

    const parts = name.trim().split(/\s+/).filter(Boolean);

    if (parts.length === 1) {
      return parts[0].substring(0, 2).toUpperCase();
    }

    return (
      parts[0][0] + parts[parts.length - 1][0]
    ).toUpperCase();
  };

  // Client card
  const renderClient = ({ item }: { item: Client }) => {
    const initials = getInitials(item.name);

    const imageUrl =
      typeof item.profileImage?.url === "string"
        ? item.profileImage.url.trim()
        : "";

    return (
      <Pressable
        onPress={() => router.push(`/clients/${item._id}`)}
        style={({ pressed }) => [
          styles.card,
          {
            padding: isSmallPhone ? 11 : isDesktop ? 18 : 14,
            marginHorizontal: isDesktop ? 7 : 0,
            minHeight: isDesktop ? 130 : undefined,
          },
          pressed && styles.cardPressed,
        ]}
      >
        <View
          style={[
            styles.avatarWrapper,
            {
              width: isSmallPhone ? 44 : isDesktop ? 58 : 52,
              height: isSmallPhone ? 44 : isDesktop ? 58 : 52,
              borderRadius: isSmallPhone ? 22 : 29,
              marginRight: isSmallPhone ? 9 : 13,
            },
          ]}
        >
          {imageUrl ? (
            <Image
              source={{ uri: imageUrl }}
              style={styles.profileImage}
              resizeMode="cover"
              onError={() =>
                console.log("CLIENT IMAGE LOAD ERROR:", imageUrl)
              }
            />
          ) : (
            <View style={styles.avatarFallback}>
              <Text
                style={[
                  styles.avatarText,
                  { fontSize: isSmallPhone ? 15 : 19 },
                ]}
              >
                {initials}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.clientInfo}>
          <Text
            style={[
              styles.clientName,
              {
                fontSize: isSmallPhone ? 14 : isDesktop ? 17 : 16,
              },
            ]}
            numberOfLines={1}
          >
            {item.name?.trim() || "Unknown Client"}
          </Text>

          {item.phone ? (
            <View style={styles.infoRow}>
              <Ionicons
                name="call-outline"
                size={14}
                color="#8C6870"
              />
              <Text
                style={styles.phone}
                numberOfLines={1}
              >
                {item.phone}
              </Text>
            </View>
          ) : null}

          {item.email ? (
            <View style={styles.infoRow}>
              <Ionicons
                name="mail-outline"
                size={14}
                color="#8C6870"
              />
              <Text
                style={styles.email}
                numberOfLines={1}
              >
                {item.email}
              </Text>
            </View>
          ) : null}

          {item.address ? (
            <View style={styles.infoRow}>
              <Ionicons
                name="location-outline"
                size={14}
                color="#8C6870"
              />
              <Text
                style={styles.address}
                numberOfLines={1}
              >
                {item.address}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.rightSide}>
          <View
            style={[
              styles.status,
              item.isActive
                ? styles.activeStatus
                : styles.inactiveStatus,
            ]}
          >
            <View
              style={[
                styles.statusDot,
                item.isActive
                  ? styles.activeDot
                  : styles.inactiveDot,
              ]}
            />
            <Text
              style={[
                styles.statusText,
                item.isActive
                  ? styles.activeText
                  : styles.inactiveText,
              ]}
            >
              {item.isActive ? "Active" : "Inactive"}
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={19}
            color="#B99BA2"
          />
        </View>
      </Pressable>
    );
  };

  // Empty state
  const renderEmpty = () => {
    if (loading) return null;

    return (
      <View style={styles.empty}>
        <View style={styles.emptyIcon}>
          <Ionicons
            name={search.trim() ? "search-outline" : "people-outline"}
            size={35}
            color="#A93650"
          />
        </View>

        <Text style={styles.emptyTitle}>
          {search.trim() ? "No Clients Found" : "No Clients Yet"}
        </Text>

        <Text style={styles.emptyText}>
          {search.trim()
            ? "Try searching with another name, phone number or email."
            : "Start building your salon client database by adding your first client."}
        </Text>

        {search.trim() ? (
          <Pressable
            onPress={clearSearch}
            style={styles.emptyButton}
          >
            <Text style={styles.emptyButtonText}>
              Clear Search
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => router.push("/clients/add-client")}
            style={styles.emptyButton}
          >
            <Ionicons name="add" size={19} color="#FFFFFF" />
            <Text style={styles.emptyButtonText}>
              Add Client
            </Text>
          </Pressable>
        )}
      </View>
    );
  };

  // Action button
  const renderActionButton = (
    title: string,
    icon: keyof typeof Ionicons.glyphMap,
    onPress: () => void,
    primary = false,
    disabled = false
  ) => (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.actionButton,
        primary ? styles.primaryAction : styles.secondaryAction,
        {
          minHeight: isSmallPhone ? 39 : 44,
          paddingHorizontal: isDesktop ? 17 : isSmallPhone ? 10 : 13,
        },
        pressed && styles.buttonPressed,
        disabled && styles.disabledButton,
      ]}
    >
      {disabled && title === "Importing" ? (
        <ActivityIndicator
          size="small"
          color={primary ? "#FFFFFF" : "#A93650"}
        />
      ) : (
        <Ionicons
          name={icon}
          size={isSmallPhone ? 15 : 17}
          color={primary ? "#FFFFFF" : "#A93650"}
        />
      )}

      <Text
        style={[
          styles.actionButtonText,
          primary
            ? styles.primaryActionText
            : styles.secondaryActionText,
          { fontSize: isDesktop ? 13 : isSmallPhone ? 11 : 12 },
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View
        style={[
          styles.contentWrapper,
          {
            maxWidth: contentMaxWidth,
            paddingHorizontal: horizontalPadding,
          },
        ]}
      >
        {/* HEADER */}
        <View
          style={[
            styles.header,
            isDesktop && styles.desktopHeader,
          ]}
        >
          <View style={styles.headerTop}>
            <View style={styles.headerLeft}>
              <Text
                style={[
                  styles.heading,
                  {
                    fontSize: isSmallPhone
                      ? 24
                      : isDesktop
                      ? 32
                      : 27,
                  },
                ]}
              >
                Clients
              </Text>

              <View style={styles.countRow}>
                <View style={styles.countDot} />
                <Text style={styles.subHeading}>
                  {totalClients}{" "}
                  {totalClients === 1 ? "client" : "clients"}
                </Text>
              </View>
            </View>

            <View style={styles.headerIcon}>
              <Ionicons
                name="people-outline"
                size={25}
                color="#A93650"
              />
            </View>
          </View>

          <View
            style={[
              styles.headerActions,
              isDesktop && styles.desktopActions,
            ]}
          >
            {renderActionButton(
              "Download",
              "download-outline",
              handleDownloadSample
            )}

            {renderActionButton(
              bulkImporting ? "Importing" : "Import",
              "cloud-upload-outline",
              handleBulkImport,
              false,
              bulkImporting
            )}

            {renderActionButton(
              "Add Client",
              "add",
              () => router.push("/clients/add-client"),
              true
            )}
          </View>
        </View>

        {/* SEARCH */}
        <View
          style={[
            styles.searchContainer,
            {
              height: isSmallPhone ? 48 : 53,
              maxWidth: isDesktop ? 700 : undefined,
            },
          ]}
        >
          <Ionicons
            name="search-outline"
            size={19}
            color="#9D7D85"
          />

          <TextInput
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={handleSearch}
            placeholder="Search name, phone or email..."
            placeholderTextColor="#B9A2A8"
            style={styles.searchInput}
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
          />

          {search.length > 0 && (
            <Pressable
              onPress={clearSearch}
              hitSlop={8}
              style={styles.clearSearchButton}
            >
              <Ionicons
                name="close-circle"
                size={19}
                color="#A98B93"
              />
            </Pressable>
          )}

          <Pressable
            onPress={handleSearch}
            style={({ pressed }) => [
              styles.searchButton,
              {
                width: isSmallPhone ? 39 : 43,
                height: isSmallPhone ? 39 : 43,
              },
              pressed && styles.buttonPressed,
            ]}
          >
            <Ionicons
              name="search"
              size={17}
              color="#FFFFFF"
            />
          </Pressable>
        </View>

        {/* CLIENT LIST */}
        {loading && clients.length === 0 ? (
          <View style={styles.loader}>
            <View style={styles.loaderCircle}>
              <ActivityIndicator
                size="large"
                color="#A93650"
              />
            </View>

            <Text style={styles.loadingText}>
              Loading clients...
            </Text>

            <Text style={styles.loadingSubText}>
              Please wait
            </Text>
          </View>
        ) : (
          <FlatList
            key={`clients-${numColumns}`}
            style={styles.flatList}
            data={clients}
            numColumns={numColumns}
            keyExtractor={(item, index) =>
              item?._id || `client-${index}`
            }
            renderItem={renderClient}
            ListEmptyComponent={renderEmpty}
            columnWrapperStyle={
              numColumns > 1 ? styles.columnWrapper : undefined
            }
            contentContainerStyle={[
              styles.list,
              clients.length === 0 && styles.emptyList,
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor="#A93650"
                colors={["#A93650"]}
              />
            }
          />
        )}

        {/* PAGINATION */}
        {clients.length > 0 && (
          <View style={styles.pagination}>
            <View style={styles.paginationInner}>
              <Ionicons
                name="people-outline"
                size={15}
                color="#A93650"
              />
              <Text style={styles.paginationText}>
                Page {currentPage} of {totalPages}
              </Text>
            </View>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: "100%",
    backgroundColor: "#FFF9F7",
  },

  contentWrapper: {
    flex: 1,
    width: "100%",
    alignSelf: "center",
  },

  // Header
  header: {
    paddingTop: 20,
    paddingBottom: 17,
    gap: 16,
  },

  desktopHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 24,
    paddingTop: 30,
    paddingBottom: 22,
  },

  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flex: 1,
    minWidth: 0,
  },

  headerLeft: {
    flex: 1,
    minWidth: 0,
  },

  heading: {
    color: "#351B23",
    fontWeight: "800",
    letterSpacing: -0.8,
  },

  countRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 5,
  },

  countDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#A93650",
    marginRight: 7,
  },

  subHeading: {
    fontSize: 14,
    color: "#94747C",
    fontWeight: "600",
  },

  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: "#F9E8EB",
    alignItems: "center",
    justifyContent: "center",
  },

  // Actions
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 9,
  },

  desktopActions: {
    flexWrap: "nowrap",
    justifyContent: "flex-end",
  },

  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 25,
    gap: 6,
    borderWidth: 1,
  },

  secondaryAction: {
    backgroundColor: "#FFFFFF",
    borderColor: "#E7C6CE",
  },

  primaryAction: {
    backgroundColor: "#A93650",
    borderColor: "#A93650",
    shadowColor: "#A93650",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 5,
    elevation: 3,
  },

  actionButtonText: {
    fontWeight: "800",
  },

  primaryActionText: {
    color: "#FFFFFF",
  },

  secondaryActionText: {
    color: "#A93650",
  },

  buttonPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.97 }],
  },

  disabledButton: {
    opacity: 0.6,
  },

  // Search
  searchContainer: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EEDDE1",
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 13,
    paddingRight: 5,
    marginBottom: 17,
    shadowColor: "#3D1B25",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    height: "100%",
    marginLeft: 9,
    color: "#351B23",
    fontSize: 14,
    paddingVertical: 0,
  },

  clearSearchButton: {
    padding: 5,
    marginRight: 2,
  },

  searchButton: {
    borderRadius: 12,
    backgroundColor: "#A93650",
    alignItems: "center",
    justifyContent: "center",
  },

  // List
  flatList: {
    flex: 1,
    width: "100%",
  },

  list: {
    paddingTop: 3,
    paddingBottom: 30,
  },

  columnWrapper: {
    justifyContent: "space-between",
    marginBottom: 0,
  },

  emptyList: {
    flexGrow: 1,
  },

  // Client card
  card: {
    flex: 1,
    minWidth: 0,
    backgroundColor: "#FFFFFF",
    marginBottom: 13,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#F0E2E5",
    borderRadius: 17,
    shadowColor: "#3D1B25",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 7,
    elevation: 2,
  },

  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },

  // Avatar
  avatarWrapper: {
    overflow: "hidden",
    backgroundColor: "#F8DDE2",
    flexShrink: 0,
  },

  profileImage: {
    width: "100%",
    height: "100%",
  },

  avatarFallback: {
    width: "100%",
    height: "100%",
    backgroundColor: "#F8DDE2",
    alignItems: "center",
    justifyContent: "center",
  },

  avatarText: {
    color: "#8E2F48",
    fontWeight: "800",
  },

  // Client info
  clientInfo: {
    flex: 1,
    minWidth: 0,
  },

  clientName: {
    color: "#351B23",
    fontWeight: "800",
    marginBottom: 5,
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 3,
    minWidth: 0,
  },

  phone: {
    color: "#70545C",
    fontSize: 13,
    flexShrink: 1,
  },

  email: {
    color: "#967B82",
    fontSize: 12,
    flexShrink: 1,
  },

  address: {
    color: "#967B82",
    fontSize: 12,
    flexShrink: 1,
  },

  // Right side
  rightSide: {
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 9,
    marginLeft: 8,
    flexShrink: 0,
  },

  status: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },

  activeStatus: {
    backgroundColor: "#E8F7EE",
  },

  inactiveStatus: {
    backgroundColor: "#F3E9EB",
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  activeDot: {
    backgroundColor: "#267A45",
  },

  inactiveDot: {
    backgroundColor: "#87616B",
  },

  statusText: {
    fontSize: 11,
    fontWeight: "800",
  },

  activeText: {
    color: "#267A45",
  },

  inactiveText: {
    color: "#87616B",
  },

  // Loading
  loader: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  loaderCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#F9E3E7",
    alignItems: "center",
    justifyContent: "center",
  },

  loadingText: {
    marginTop: 14,
    color: "#70545C",
    fontSize: 16,
    fontWeight: "700",
  },

  loadingSubText: {
    marginTop: 4,
    color: "#B49BA2",
    fontSize: 13,
  },

  // Empty state
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },

  emptyIcon: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: "#F9E3E7",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 17,
  },

  emptyTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: "#351B23",
    textAlign: "center",
  },

  emptyText: {
    marginTop: 8,
    color: "#967B82",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },

  emptyButton: {
    marginTop: 21,
    backgroundColor: "#A93650",
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 24,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    shadowColor: "#A93650",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 7,
    elevation: 4,
  },

  emptyButtonText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 14,
  },

  // Pagination
  pagination: {
    alignSelf: "center",
    marginVertical: 9,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#F0E2E5",
    shadowColor: "#3D1B25",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },

  paginationInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  paginationText: {
    color: "#896D75",
    fontSize: 13,
    fontWeight: "700",
  },
});
