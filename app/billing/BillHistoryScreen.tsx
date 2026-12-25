
import React, { useCallback, useEffect, useState } from "react";

import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  Alert,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "expo-router";

import {
  getBills,
  getBillById,
} from "../../src/features/bills/billsSlice";

import {
  generateInvoicePdf,
  shareInvoicePdf,
} from "../../src/utils/invoicePdf";

const COLORS = {
  background: "#F8F2EF",
  primary: "#8A243B",
  text: "#33282C",
  muted: "#9B8A90",
  border: "#EFE5E2",
  white: "#FFFFFF",
};

const FILTERS = ["All", "Paid", "Pending", "Failed"];

export default function BillHistoryScreen() {
  const dispatch = useDispatch<any>();
  const router = useRouter();

 const bills = useSelector((state: any) => state.bills?.bills || []);
const pagination = useSelector((state: any) => state.bills?.pagination || {});
const loading = useSelector((state: any) => state.bills?.loading);

  const fetchingSingle = useSelector(
    (state: any) => state.billing?.fetchingSingle
  );

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedBill, setSelectedBill] = useState<any>(null);
  const [sharing, setSharing] = useState(false);

  const loadBills = useCallback(
    async (pageNumber = 1, searchText = search, filter = activeFilter) => {
      try {
        await dispatch(
          getBills({
            search: searchText.trim(),
            page: pageNumber,
            limit: 20,
            paymentStatus: filter === "All" ? "" : filter,
          })
        ).unwrap();

        setPage(pageNumber);
      } catch (error: any) {
        Alert.alert(
          "Error",
          error || "Unable to load bill history."
        );
      }
    },
    [dispatch, search, activeFilter]
  );

  useEffect(() => {
    loadBills(1, "", "All");
  }, []);

  const handleSearch = () => {
    loadBills(1, search, activeFilter);
  };

  const handleFilter = (filter: string) => {
    setActiveFilter(filter);
    loadBills(1, search, filter);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadBills(1);
    setRefreshing(false);
  };

  const loadMore = () => {
    if (
      !loading &&
      pagination?.hasNextPage
    ) {
      loadBills(page + 1);
    }
  };

  const formatMoney = (value: any) =>
    Number(value || 0).toLocaleString("en-IN");

  const formatDate = (date: any) => {
    if (!date) return "N/A";

    const parsed = new Date(date);

    if (isNaN(parsed.getTime())) return "N/A";

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusColor = (status: string) => {
    switch (String(status || "").toLowerCase()) {
      case "paid":
        return "#16834A";
      case "pending":
        return "#C18424";
      case "failed":
      case "cancelled":
        return "#C43B45";
      default:
        return "#8A243B";
    }
  };

  const openBillDetails = async (bill: any) => {
    try {
      const result = await dispatch(
        getBillById(bill._id)
      ).unwrap();

      setSelectedBill(result || bill);
    } catch (error: any) {
      Alert.alert(
        "Error",
        error || "Unable to load bill details."
      );
    }
  };

  const handleSharePDF = async (bill: any) => {
    try {
      setSharing(true);

      const fullBill = bill?._id
        ? await dispatch(getBillById(bill._id)).unwrap()
        : bill;

      const uri = await generateInvoicePdf(fullBill);
      await shareInvoicePdf(uri);
    } catch (error: any) {
      Alert.alert(
        "PDF Error",
        error?.message || "Unable to share invoice."
      );
    } finally {
      setSharing(false);
    }
  };

  const renderBill = ({ item }: { item: any }) => {
    const clientName =
      item.clientName ||
      item.client?.name ||
      "Unknown Client";

    const invoice =
      item.invoiceNumber || "Invoice";

    const status =
      item.paymentStatus || "Unknown";

    return (
      <Pressable
        style={styles.billCard}
        onPress={() => openBillDetails(item)}
      >
        <View style={styles.billTop}>
          <View style={styles.invoiceInfo}>
            <Text style={styles.invoiceLabel}>
              INVOICE NUMBER
            </Text>

            <Text style={styles.invoiceNumber}>
              {invoice}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor:
                  `${getStatusColor(status)}15`,
              },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: getStatusColor(status) },
              ]}
            >
              {status}
            </Text>
          </View>
        </View>

        <View style={styles.billDivider} />

        <View style={styles.clientRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {clientName.charAt(0).toUpperCase()}
            </Text>
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.clientName}>
              {clientName}
            </Text>

            <Text style={styles.billDate}>
              {formatDate(item.billDate || item.createdAt)}
            </Text>
          </View>

          <View style={styles.amountContainer}>
            <Text style={styles.amountLabel}>
              TOTAL
            </Text>

            <Text style={styles.amount}>
              ₹{formatMoney(item.grandTotal)}
            </Text>
          </View>
        </View>

        <View style={styles.billBottom}>
          <Text style={styles.paymentMethod}>
            Payment: {item.paymentMethod || "N/A"}
          </Text>

          <Text style={styles.viewDetails}>
            View Details →
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar
        backgroundColor={COLORS.background}
        barStyle="dark-content"
      />

      <View style={styles.container}>
        {/* HEADER */}

        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Text style={styles.backText}>‹</Text>
          </Pressable>

          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>
              Bill History
            </Text>
            <Text style={styles.headerSubtitle}>
              Manage your salon invoices
            </Text>
          </View>

          <Pressable
            onPress={() => loadBills(1)}
            style={styles.refreshButton}
          >
            <Text style={styles.refreshText}>↻</Text>
          </Pressable>
        </View>

        {/* SUMMARY */}

        <View style={styles.summaryCard}>
          <View>
            <Text style={styles.summaryLabel}>
              TOTAL BILLS
            </Text>

            <Text style={styles.summaryValue}>
              {pagination?.total ?? bills.length}
            </Text>
          </View>

          <View style={styles.summaryDivider} />

          <View>
            <Text style={styles.summaryLabel}>
              CURRENT PAGE
            </Text>

            <Text style={styles.summaryValue}>
              {pagination?.page ?? page}
            </Text>
          </View>
        </View>

        {/* SEARCH */}

        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>⌕</Text>

          <TextInput
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={handleSearch}
            placeholder="Search invoice or client..."
            placeholderTextColor="#B9A2A8"
            style={styles.searchInput}
            returnKeyType="search"
          />

          {search.length > 0 && (
            <Pressable
              onPress={() => {
                setSearch("");
                loadBills(1, "", activeFilter);
              }}
            >
              <Text style={styles.clearText}>×</Text>
            </Pressable>
          )}

          <Pressable
            style={styles.searchButton}
            onPress={handleSearch}
          >
            <Text style={styles.searchButtonText}>
              Search
            </Text>
          </Pressable>
        </View>

        {/* FILTERS */}

        <View style={styles.filterRow}>
          {FILTERS.map((filter) => {
            const active = activeFilter === filter;

            return (
              <Pressable
                key={filter}
                onPress={() => handleFilter(filter)}
                style={[
                  styles.filterButton,
                  active && styles.activeFilter,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.activeFilterText,
                  ]}
                >
                  {filter}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* BILL LIST */}

        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>
            Recent Invoices
          </Text>

          <Text style={styles.listCount}>
            {pagination?.total ?? bills.length} bills
          </Text>
        </View>

        <FlatList
          data={bills}
          keyExtractor={(item) => item._id}
          renderItem={renderBill}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={COLORS.primary}
            />
          }
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            loading ? (
              <ActivityIndicator
                size="large"
                color={COLORS.primary}
                style={{ marginTop: 40 }}
              />
            ) : (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyIcon}>▤</Text>
                <Text style={styles.emptyTitle}>
                  No Bills Found
                </Text>
                <Text style={styles.emptyText}>
                  Your invoices will appear here.
                </Text>
              </View>
            )
          }
          ListFooterComponent={
            loading && bills.length > 0 ? (
              <ActivityIndicator
                color={COLORS.primary}
                style={{ padding: 15 }}
              />
            ) : null
          }
        />
      </View>

      {/* BILL DETAILS MODAL */}

      <Modal
        visible={!!selectedBill}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedBill(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Invoice Details
              </Text>

              <Pressable
                onPress={() => setSelectedBill(null)}
              >
                <Text style={styles.closeText}>×</Text>
              </Pressable>
            </View>

            {fetchingSingle ? (
              <ActivityIndicator
                size="large"
                color={COLORS.primary}
              />
            ) : selectedBill ? (
              <>
                <Text style={styles.detailInvoice}>
                  {selectedBill.invoiceNumber || "Invoice"}
                </Text>

                <Text style={styles.detailClient}>
                  {selectedBill.clientName ||
                    selectedBill.client?.name ||
                    "Unknown Client"}
                </Text>

                <Text style={styles.detailDate}>
                  {formatDate(
                    selectedBill.billDate ||
                    selectedBill.createdAt
                  )}
                </Text>

                <View style={styles.billDivider} />

                <Text style={styles.detailSection}>
                  SERVICES
                </Text>

                <ScrollView style={{ maxHeight: 190 }}>
                  {(selectedBill.items || []).map(
                    (item: any, index: number) => (
                      <View
                        key={item._id || index}
                        style={styles.detailItem}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={styles.detailService}>
                            {item.serviceName ||
                              item.service?.name ||
                              "Service"}
                          </Text>
                          <Text style={styles.detailQuantity}>
                            Qty: {item.quantity || 1}
                          </Text>
                        </View>

                        <Text style={styles.detailPrice}>
                          ₹{formatMoney(
                            item.total ??
                            (item.price || 0) *
                            (item.quantity || 1)
                          )}
                        </Text>
                      </View>
                    )
                  )}
                </ScrollView>

                <View style={styles.billDivider} />

                <View style={styles.detailTotalRow}>
                  <Text style={styles.detailTotalLabel}>
                    Subtotal
                  </Text>
                  <Text style={styles.detailPrice}>
                    ₹{formatMoney(selectedBill.subtotal)}
                  </Text>
                </View>

                <View style={styles.detailTotalRow}>
                  <Text style={styles.detailTotalLabel}>
                    Discount
                  </Text>
                  <Text style={styles.detailPrice}>
                    ₹{formatMoney(selectedBill.discount)}
                  </Text>
                </View>

                <View style={styles.detailTotalRow}>
                  <Text style={styles.detailGrandLabel}>
                    Grand Total
                  </Text>
                  <Text style={styles.detailGrandValue}>
                    ₹{formatMoney(selectedBill.grandTotal)}
                  </Text>
                </View>

                <Text style={styles.detailPayment}>
                  Payment: {selectedBill.paymentMethod || "N/A"}
                  {"  "}·{"  "}
                  {selectedBill.paymentStatus || "Unknown"}
                </Text>

                <Pressable
                  style={styles.pdfButton}
                  disabled={sharing}
                  onPress={() => handleSharePDF(selectedBill)}
                >
                  <Text style={styles.pdfButtonText}>
                    {sharing ? "Preparing PDF..." : "Share Invoice PDF"}
                  </Text>
                </Pressable>
              </>
            ) : null}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: 18,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  backText: {
    color: COLORS.primary,
    fontSize: 30,
    lineHeight: 34,
  },
  headerTitle: {
    color: COLORS.text,
    fontSize: 21,
    fontWeight: "900",
  },
  headerSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 3,
  },
  refreshButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  refreshText: {
    fontSize: 24,
    color: COLORS.primary,
  },
  summaryCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    padding: 19,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  summaryLabel: {
    color: "#EED9DF",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  summaryValue: {
    color: COLORS.white,
    fontSize: 25,
    fontWeight: "900",
    marginTop: 5,
  },
  summaryDivider: {
    width: 1,
    height: 38,
    backgroundColor: "#C78C9B",
    marginHorizontal: 35,
  },
  searchContainer: {
    minHeight: 47,
    borderWidth: 1,
    borderColor: "#EEDDE1",
    borderRadius: 12,
    backgroundColor: COLORS.white,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
  },
  searchIcon: {
    color: COLORS.primary,
    fontSize: 22,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13,
    paddingVertical: 10,
  },
  clearText: {
    fontSize: 23,
    color: COLORS.muted,
    paddingHorizontal: 5,
  },
  searchButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
  },
  searchButtonText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "800",
  },
  filterRow: {
    flexDirection: "row",
    gap: 7,
    marginTop: 16,
    marginBottom: 19,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    backgroundColor: COLORS.white,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  activeFilter: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    color: "#79676D",
    fontSize: 11,
    fontWeight: "700",
  },
  activeFilterText: {
    color: COLORS.white,
  },
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  listTitle: {
    fontSize: 16,
    color: COLORS.text,
    fontWeight: "900",
  },
  listCount: {
    color: COLORS.muted,
    fontSize: 11,
  },
  listContent: {
    paddingBottom: 30,
    flexGrow: 1,
  },
  billCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: "#F0E6E3",
  },
  billTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  invoiceLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  invoiceNumber: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: "900",
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "900",
  },
  billDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 13,
  },
  clientRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: "#F6E6E8",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  avatarText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: "900",
  },
  clientName: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "800",
  },
  billDate: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },
  amountContainer: {
    alignItems: "flex-end",
  },
  amountLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: "800",
  },
  amount: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: "900",
    marginTop: 3,
  },
  billBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 13,
  },
  paymentMethod: {
    color: COLORS.muted,
    fontSize: 10,
  },
  viewDetails: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: "900",
  },
  emptyContainer: {
    alignItems: "center",
    paddingTop: 65,
  },
  emptyIcon: {
    color: "#D8B9C1",
    fontSize: 42,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "900",
    marginTop: 12,
  },
  emptyText: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(35,20,25,0.45)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 21,
    maxHeight: "85%",
    paddingBottom: 30,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 17,
  },
  modalTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: "900",
  },
  closeText: {
    color: COLORS.primary,
    fontSize: 29,
  },
  detailInvoice: {
    color: COLORS.primary,
    fontSize: 17,
    fontWeight: "900",
  },
  detailClient: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "800",
    marginTop: 8,
  },
  detailDate: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4,
  },
  detailSection: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: "900",
    marginBottom: 10,
    letterSpacing: 1,
  },
  detailItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  detailService: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "800",
  },
  detailQuantity: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 3,
  },
  detailPrice: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "700",
  },
  detailTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 9,
  },
  detailTotalLabel: {
    color: COLORS.muted,
    fontSize: 12,
  },
  detailGrandLabel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "900",
  },
  detailGrandValue: {
    color: COLORS.primary,
    fontSize: 17,
    fontWeight: "900",
  },
  detailPayment: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 13,
  },
  pdfButton: {
    backgroundColor: COLORS.primary,
    minHeight: 47,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 17,
  },
  pdfButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "900",
  },
});
