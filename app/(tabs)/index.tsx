import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Easing,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";

type TransactionType = "income" | "expense";

type Transaction = {
  id: string;
  title: string;
  amount: number;
  category: string;
  type: TransactionType;
  note: string;
  date: string;
  createdAt?: string;
  monthKey?: string;
};

type Profile = {
  name: string;
  email: string;
  phone: string;
  profileImage: string | null;
};

const STORAGE_KEY = "premium_expense_tracker_data";
const PROFILE_STORAGE_KEY = "premium_expense_tracker_profile";

const defaultProfile: Profile = {
  name: "Money User",
  email: "",
  phone: "",
  profileImage: null,
};

const categories = [
  "All",
  "Food",
  "Travel",
  "Shopping",
  "Bills",
  "Salary",
  "Health",
  "Education",
  "Other",
];

const quickCategories = [
  "Food",
  "Travel",
  "Shopping",
  "Bills",
  "Salary",
  "Health",
  "Education",
  "Other",
];

const getMonthKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

const getMonthLabel = (monthKey: string) => {
  if (monthKey === "All") return "All Time";

  const [year, month] = monthKey.split("-");
  const date = new Date(Number(year), Number(month) - 1);

  return date.toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
  });
};

const getTransactionMonthKey = (item: Transaction) => {
  if (item.monthKey) return item.monthKey;

  if (item.createdAt) {
    const createdDate = new Date(item.createdAt);

    if (!Number.isNaN(createdDate.getTime())) {
      return getMonthKey(createdDate);
    }
  }

  const parsedDate = new Date(item.date);

  if (!Number.isNaN(parsedDate.getTime())) {
    return getMonthKey(parsedDate);
  }

  return getMonthKey(new Date());
};

export default function HomeScreen() {
  const [showSplash, setShowSplash] = useState(true);

  const splashOpacity = useRef(new Animated.Value(0)).current;
  const splashScale = useRef(new Animated.Value(0.82)).current;
  const splashFloat = useRef(new Animated.Value(0)).current;
  const splashProgress = useRef(new Animated.Value(0)).current;

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [profile, setProfile] = useState<Profile>(defaultProfile);
  const [isDataLoaded, setIsDataLoaded] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [type, setType] = useState<TransactionType>("expense");
  const [category, setCategory] = useState("Food");

  const [searchText, setSearchText] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [activeMonth, setActiveMonth] = useState(getMonthKey(new Date()));

  const [tempProfileName, setTempProfileName] = useState("");
  const [tempProfileEmail, setTempProfileEmail] = useState("");
  const [tempProfilePhone, setTempProfilePhone] = useState("");
  const [tempProfileImage, setTempProfileImage] = useState<string | null>(null);

  useEffect(() => {
    loadAppData();
  }, []);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(splashOpacity, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),

      Animated.spring(splashScale, {
        toValue: 1,
        friction: 5,
        tension: 55,
        useNativeDriver: true,
      }),

      Animated.loop(
        Animated.sequence([
          Animated.timing(splashFloat, {
            toValue: -10,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(splashFloat, {
            toValue: 0,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
        { iterations: 2 }
      ),

      Animated.timing(splashProgress, {
        toValue: 1,
        duration: 2300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();

    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 2600);

    return () => clearTimeout(timer);
  }, [splashOpacity, splashScale, splashFloat, splashProgress]);

  useEffect(() => {
    if (isDataLoaded) {
      saveTransactions(transactions);
    }
  }, [transactions, isDataLoaded]);

  useEffect(() => {
    if (isDataLoaded) {
      saveProfile(profile);
    }
  }, [profile, isDataLoaded]);

  const loadAppData = async () => {
    try {
      const savedTransactions = await AsyncStorage.getItem(STORAGE_KEY);
      const savedProfile = await AsyncStorage.getItem(PROFILE_STORAGE_KEY);

      if (savedTransactions) {
        setTransactions(JSON.parse(savedTransactions));
      }

      if (savedProfile) {
        setProfile(JSON.parse(savedProfile));
      }

      setIsDataLoaded(true);
    } catch {
      setIsDataLoaded(true);
      Alert.alert("Error", "Unable to load saved data");
    }
  };

  const saveTransactions = async (data: Transaction[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      Alert.alert("Error", "Unable to save transactions");
    }
  };

  const saveProfile = async (data: Profile) => {
    try {
      await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(data));
    } catch {
      Alert.alert("Error", "Unable to save profile");
    }
  };

  const resetForm = () => {
    setTitle("");
    setAmount("");
    setNote("");
    setType("expense");
    setCategory("Food");
    setEditingId(null);
  };

  const openAddModal = () => {
    resetForm();
    setModalVisible(true);
  };

  const openEditModal = (item: Transaction) => {
    setEditingId(item.id);
    setTitle(item.title);
    setAmount(String(item.amount));
    setNote(item.note);
    setType(item.type);
    setCategory(item.category);
    setModalVisible(true);
  };

  const closeModal = () => {
    resetForm();
    setModalVisible(false);
  };

  const openProfileModal = () => {
    setTempProfileName(profile.name);
    setTempProfileEmail(profile.email);
    setTempProfilePhone(profile.phone);
    setTempProfileImage(profile.profileImage);
    setProfileModalVisible(true);
  };

  const closeProfileModal = () => {
    setProfileModalVisible(false);
  };

  const pickProfileImage = async () => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      Alert.alert(
        "Permission Needed",
        "Please allow photo access to select profile picture."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets.length > 0) {
      setTempProfileImage(result.assets[0].uri);
    }
  };

  const saveProfileDetails = () => {
    const updatedProfile: Profile = {
      name: tempProfileName.trim() || "Money User",
      email: tempProfileEmail.trim(),
      phone: tempProfilePhone.trim(),
      profileImage: tempProfileImage,
    };

    setProfile(updatedProfile);
    setProfileModalVisible(false);
  };

  const removeProfileImage = () => {
    setTempProfileImage(null);
  };

  const saveTransaction = () => {
    if (!title.trim()) {
      Alert.alert("Required", "Please enter transaction title");
      return;
    }

    if (!amount.trim() || Number(amount) <= 0) {
      Alert.alert("Invalid Amount", "Please enter valid amount");
      return;
    }

    if (editingId) {
      setTransactions(
        transactions.map((item) =>
          item.id === editingId
            ? {
                ...item,
                title: title.trim(),
                amount: Number(amount),
                category,
                type,
                note: note.trim(),
              }
            : item
        )
      );
    } else {
      const now = new Date();

      const newTransaction: Transaction = {
        id: Date.now().toString(),
        title: title.trim(),
        amount: Number(amount),
        category,
        type,
        note: note.trim(),
        createdAt: now.toISOString(),
        monthKey: getMonthKey(now),
        date: now.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
      };

      setTransactions([newTransaction, ...transactions]);
      setActiveMonth(getMonthKey(now));
    }

    resetForm();
    setModalVisible(false);
  };

  const deleteTransaction = (id: string) => {
    Alert.alert("Delete Transaction", "Are you sure you want to delete it?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          setTransactions(transactions.filter((item) => item.id !== id));
        },
      },
    ]);
  };

  const monthOptions = useMemo(() => {
    const months = transactions.map((item) => getTransactionMonthKey(item));
    const uniqueMonths = Array.from(new Set(months));
    const sortedMonths = uniqueMonths.sort((a, b) => b.localeCompare(a));
    const currentMonth = getMonthKey(new Date());

    if (!sortedMonths.includes(currentMonth)) {
      sortedMonths.unshift(currentMonth);
    }

    return ["All", ...sortedMonths];
  }, [transactions]);

  const monthTransactions = useMemo(() => {
    if (activeMonth === "All") {
      return transactions;
    }

    return transactions.filter(
      (item) => getTransactionMonthKey(item) === activeMonth
    );
  }, [transactions, activeMonth]);

  const totalIncome = useMemo(() => {
    return monthTransactions
      .filter((item) => item.type === "income")
      .reduce((sum, item) => sum + item.amount, 0);
  }, [monthTransactions]);

  const totalExpense = useMemo(() => {
    return monthTransactions
      .filter((item) => item.type === "expense")
      .reduce((sum, item) => sum + item.amount, 0);
  }, [monthTransactions]);

  const balance = totalIncome - totalExpense;

  const savingsPercentage = useMemo(() => {
    if (totalIncome === 0) return 0;

    const percentage = Math.round((balance / totalIncome) * 100);

    if (percentage < 0) return 0;
    if (percentage > 100) return 100;

    return percentage;
  }, [balance, totalIncome]);

  const spendingPercentage = useMemo(() => {
    if (totalIncome === 0) return 0;

    const percentage = Math.round((totalExpense / totalIncome) * 100);

    if (percentage < 0) return 0;
    if (percentage > 100) return 100;

    return percentage;
  }, [totalExpense, totalIncome]);

  const topSpendingCategory = useMemo(() => {
    const expenseItems = monthTransactions.filter(
      (item) => item.type === "expense"
    );

    if (expenseItems.length === 0) return "No expense";

    const categoryTotals: Record<string, number> = {};

    expenseItems.forEach((item) => {
      categoryTotals[item.category] =
        (categoryTotals[item.category] || 0) + item.amount;
    });

    const sortedCategories = Object.entries(categoryTotals).sort(
      (a, b) => b[1] - a[1]
    );

    return sortedCategories[0][0];
  }, [monthTransactions]);

  const categoryBreakdown = useMemo(() => {
    const expenseItems = monthTransactions.filter(
      (item) => item.type === "expense"
    );

    if (expenseItems.length === 0 || totalExpense === 0) {
      return [];
    }

    const categoryTotals: Record<string, number> = {};

    expenseItems.forEach((item) => {
      categoryTotals[item.category] =
        (categoryTotals[item.category] || 0) + item.amount;
    });

    return Object.entries(categoryTotals)
      .map(([name, value]) => ({
        name,
        value,
        percentage: Math.round((value / totalExpense) * 100),
      }))
      .sort((a, b) => b.value - a.value);
  }, [monthTransactions, totalExpense]);

  const filteredTransactions = useMemo(() => {
    return monthTransactions.filter((item) => {
      const matchesCategory =
        activeFilter === "All" || item.category === activeFilter;

      const matchesSearch =
        item.title.toLowerCase().includes(searchText.toLowerCase()) ||
        item.category.toLowerCase().includes(searchText.toLowerCase()) ||
        item.note.toLowerCase().includes(searchText.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [monthTransactions, activeFilter, searchText]);

  const getCategoryIcon = (itemCategory: string) => {
    switch (itemCategory) {
      case "Food":
        return "🍔";
      case "Travel":
        return "🚕";
      case "Shopping":
        return "🛍️";
      case "Bills":
        return "🧾";
      case "Salary":
        return "💼";
      case "Health":
        return "🏥";
      case "Education":
        return "📚";
      default:
        return "💰";
    }
  };

  const getProfileInitial = () => {
    const cleanName = profile.name.trim();

    if (!cleanName) return "₹";

    return cleanName.charAt(0).toUpperCase();
  };

  const renderTransaction = ({ item }: { item: Transaction }) => {
    const isIncome = item.type === "income";

    return (
      <View style={styles.transactionCard}>
        <View style={styles.transactionIconBox}>
          <Text style={styles.transactionEmoji}>
            {getCategoryIcon(item.category)}
          </Text>
        </View>

        <View style={styles.transactionContent}>
          <Text style={styles.transactionTitle} numberOfLines={1}>
            {item.title}
          </Text>

          <Text style={styles.transactionMeta} numberOfLines={1}>
            {item.category} • {item.date}
          </Text>

          {item.note ? (
            <Text style={styles.transactionNote} numberOfLines={1}>
              {item.note}
            </Text>
          ) : null}
        </View>

        <View style={styles.transactionAmountBox}>
          <Text
            style={[
              styles.transactionAmount,
              isIncome ? styles.incomeColor : styles.expenseColor,
            ]}
          >
            {isIncome ? "+" : "-"}₹{item.amount}
          </Text>

          <View style={styles.actionRow}>
            <TouchableOpacity onPress={() => openEditModal(item)}>
              <Text style={styles.editButton}>Edit</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => deleteTransaction(item.id)}>
              <Text style={styles.deleteButton}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  if (showSplash) {
    return (
      <SafeAreaView style={styles.splashSafeArea}>
        <StatusBar barStyle="light-content" backgroundColor="#09090b" />

        <LinearGradient
          colors={["#09090b", "#18181b", "#27272a"]}
          style={styles.splashContainer}
        >
          <Animated.View
            style={[
              styles.splashContent,
              {
                opacity: splashOpacity,
                transform: [{ scale: splashScale }, { translateY: splashFloat }],
              },
            ]}
          >
            <View style={styles.splashLogoOuter}>
              <View style={styles.splashLogoInner}>
                <Text style={styles.splashLogoText}>₹</Text>
              </View>
            </View>

            <Text style={styles.splashTitle}>Money Manager</Text>
            <Text style={styles.splashSubtitle}>
              Track. Save. Grow your money.
            </Text>

            <View style={styles.splashStatsRow}>
              <View style={styles.splashMiniCard}>
                <Text style={styles.splashMiniValue}>Smart</Text>
                <Text style={styles.splashMiniLabel}>Tracking</Text>
              </View>

              <View style={styles.splashMiniCard}>
                <Text style={styles.splashMiniValue}>Local</Text>
                <Text style={styles.splashMiniLabel}>Storage</Text>
              </View>
            </View>

            <View style={styles.splashProgressBox}>
              <Animated.View
                style={[
                  styles.splashProgressFill,
                  {
                    width: splashProgress.interpolate({
                      inputRange: [0, 1],
                      outputRange: ["8%", "100%"],
                    }),
                  },
                ]}
              />
            </View>

            <Text style={styles.splashLoadingText}>
              Preparing your wallet...
            </Text>
          </Animated.View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#09090b" />

      <View style={styles.mainContainer}>
        <ScrollView
          style={styles.mainScroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <LinearGradient
            colors={["#09090b", "#18181b", "#27272a"]}
            style={styles.heroSection}
          >
            <View style={styles.headerRow}>
              <View style={styles.headerTextBox}>
                <Text style={styles.greeting}>
                  Welcome back, {profile.name.split(" ")[0] || "User"}
                </Text>
                <Text style={styles.appTitle}>Money Manager</Text>
              </View>

              <TouchableOpacity
                style={styles.profileCircle}
                onPress={openProfileModal}
              >
                {profile.profileImage ? (
                  <Image
                    source={{ uri: profile.profileImage }}
                    style={styles.profileCircleImage}
                  />
                ) : (
                  <Text style={styles.profileText}>{getProfileInitial()}</Text>
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.monthSection}>
              <Text style={styles.monthTitle}>Select Month</Text>

              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {monthOptions.map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.monthChip,
                      activeMonth === item && styles.activeMonthChip,
                    ]}
                    onPress={() => setActiveMonth(item)}
                  >
                    <Text
                      style={[
                        styles.monthChipText,
                        activeMonth === item && styles.activeMonthChipText,
                      ]}
                    >
                      {getMonthLabel(item)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={styles.balanceSection}>
              <Text style={styles.balanceLabel}>
                {activeMonth === "All" ? "All Time Balance" : "Monthly Balance"}
              </Text>
              <Text style={styles.balanceAmount}>₹{balance}</Text>
              <Text style={styles.balanceSubText}>
                Income minus expenses for {getMonthLabel(activeMonth)}
              </Text>
            </View>

            <View style={styles.statRow}>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Income</Text>
                <Text style={styles.incomeAmount}>₹{totalIncome}</Text>
              </View>

              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Expense</Text>
                <Text style={styles.expenseAmount}>₹{totalExpense}</Text>
              </View>
            </View>
          </LinearGradient>

          <View style={styles.whiteSection}>
            <View style={styles.profileCard}>
              <View style={styles.profileCardLeft}>
                <TouchableOpacity
                  style={styles.profileLargeAvatar}
                  onPress={openProfileModal}
                >
                  {profile.profileImage ? (
                    <Image
                      source={{ uri: profile.profileImage }}
                      style={styles.profileLargeImage}
                    />
                  ) : (
                    <Text style={styles.profileLargeInitial}>
                      {getProfileInitial()}
                    </Text>
                  )}
                </TouchableOpacity>

                <View style={styles.profileInfoBox}>
                  <Text style={styles.profileName} numberOfLines={1}>
                    {profile.name}
                  </Text>
                  <Text style={styles.profileInfoText} numberOfLines={1}>
                    {profile.email || "Add your email"}
                  </Text>
                  <Text style={styles.profileInfoText} numberOfLines={1}>
                    {profile.phone || "Add your phone number"}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.profileEditButton}
                onPress={openProfileModal}
              >
                <Text style={styles.profileEditButtonText}>Edit</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.analyticsCard}>
              <View style={styles.analyticsTopRow}>
                <View>
                  <Text style={styles.insightTitle}>Analytics</Text>
                  <Text style={styles.insightSubText}>
                    Summary for {getMonthLabel(activeMonth)}
                  </Text>
                </View>

                <View style={styles.scoreCircle}>
                  <Text style={styles.scoreText}>{savingsPercentage}%</Text>
                </View>
              </View>

              <View style={styles.analyticsGrid}>
                <View style={styles.analyticsBox}>
                  <Text style={styles.analyticsLabel}>Savings</Text>
                  <Text style={styles.analyticsValue}>
                    ₹{balance > 0 ? balance : 0}
                  </Text>
                </View>

                <View style={styles.analyticsBox}>
                  <Text style={styles.analyticsLabel}>Top Spend</Text>
                  <Text style={styles.analyticsValue}>
                    {topSpendingCategory}
                  </Text>
                </View>
              </View>

              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>Spending Progress</Text>
                <Text style={styles.progressValue}>{spendingPercentage}%</Text>
              </View>

              <View style={styles.progressBarBackground}>
                <View
                  style={[
                    styles.progressBarFill,
                    { width: `${spendingPercentage}%` },
                  ]}
                />
              </View>
            </View>

            <View style={styles.breakdownCard}>
              <View style={styles.breakdownHeader}>
                <View>
                  <Text style={styles.breakdownTitle}>Category Breakdown</Text>
                  <Text style={styles.breakdownSubTitle}>
                    Expense split for {getMonthLabel(activeMonth)}
                  </Text>
                </View>

                <View style={styles.breakdownBadge}>
                  <Text style={styles.breakdownBadgeText}>₹{totalExpense}</Text>
                </View>
              </View>

              {categoryBreakdown.length === 0 ? (
                <View style={styles.breakdownEmptyBox}>
                  <Text style={styles.breakdownEmptyText}>
                    No expense data available
                  </Text>
                </View>
              ) : (
                categoryBreakdown.map((item) => (
                  <View key={item.name} style={styles.breakdownItem}>
                    <View style={styles.breakdownItemTop}>
                      <View style={styles.breakdownNameBox}>
                        <Text style={styles.breakdownIcon}>
                          {getCategoryIcon(item.name)}
                        </Text>
                        <Text style={styles.breakdownName}>{item.name}</Text>
                      </View>

                      <View style={styles.breakdownAmountBox}>
                        <Text style={styles.breakdownAmount}>₹{item.value}</Text>
                        <Text style={styles.breakdownPercent}>
                          {item.percentage}%
                        </Text>
                      </View>
                    </View>

                    <View style={styles.breakdownBarBg}>
                      <View
                        style={[
                          styles.breakdownBarFill,
                          { width: `${item.percentage}%` },
                        ]}
                      />
                    </View>
                  </View>
                ))
              )}
            </View>

            <View style={styles.searchBox}>
              <Text style={styles.searchIcon}>⌕</Text>
              <TextInput
                placeholder="Search transactions"
                placeholderTextColor="#9ca3af"
                value={searchText}
                onChangeText={setSearchText}
                style={styles.searchInput}
                returnKeyType="search"
              />
            </View>

            <Text style={styles.sectionTitle}>Categories</Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.categoryScroll}
              keyboardShouldPersistTaps="handled"
            >
              {categories.map((item) => (
                <TouchableOpacity
                  key={item}
                  style={[
                    styles.filterChip,
                    activeFilter === item && styles.activeFilterChip,
                  ]}
                  onPress={() => setActiveFilter(item)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      activeFilter === item && styles.activeFilterChipText,
                    ]}
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.transactionHeader}>
              <Text style={styles.sectionTitle}>Recent Transactions</Text>
              <Text style={styles.transactionCount}>
                {filteredTransactions.length} items
              </Text>
            </View>

            {filteredTransactions.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyIcon}>📊</Text>
                <Text style={styles.emptyTitle}>No transactions found</Text>
                <Text style={styles.emptyText}>
                  Add transactions or change month/category filter.
                </Text>
              </View>
            ) : (
              <FlatList
                data={filteredTransactions}
                keyExtractor={(item) => item.id}
                renderItem={renderTransaction}
                scrollEnabled={false}
                contentContainerStyle={styles.transactionList}
              />
            )}
          </View>
        </ScrollView>

        <TouchableOpacity style={styles.floatingButton} onPress={openAddModal}>
          <Text style={styles.floatingButtonText}>+</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={modalVisible} transparent animationType="slide">
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 20 : 0}
        >
          <Pressable style={styles.modalBackdrop} onPress={closeModal} />

          <View style={styles.modalContainer}>
            <View style={styles.modalHandle} />

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScrollContent}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {editingId ? "Edit Transaction" : "Add Transaction"}
                </Text>

                <TouchableOpacity onPress={closeModal}>
                  <Text style={styles.closeText}>Close</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.typeSelector}>
                <TouchableOpacity
                  style={[
                    styles.typeOption,
                    type === "expense" && styles.activeExpenseType,
                  ]}
                  onPress={() => setType("expense")}
                >
                  <Text
                    style={[
                      styles.typeOptionText,
                      type === "expense" && styles.activeTypeText,
                    ]}
                  >
                    Expense
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.typeOption,
                    type === "income" && styles.activeIncomeType,
                  ]}
                  onPress={() => setType("income")}
                >
                  <Text
                    style={[
                      styles.typeOptionText,
                      type === "income" && styles.activeTypeText,
                    ]}
                  >
                    Income
                  </Text>
                </TouchableOpacity>
              </View>

              <TextInput
                placeholder="Title"
                placeholderTextColor="#9ca3af"
                value={title}
                onChangeText={setTitle}
                style={styles.input}
                returnKeyType="next"
              />

              <TextInput
                placeholder="Amount"
                placeholderTextColor="#9ca3af"
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                style={styles.input}
                returnKeyType="next"
              />

              <TextInput
                placeholder="Note optional"
                placeholderTextColor="#9ca3af"
                value={note}
                onChangeText={setNote}
                style={styles.input}
                returnKeyType="done"
              />

              <Text style={styles.inputLabel}>Select Category</Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {quickCategories.map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.modalCategoryChip,
                      category === item && styles.activeModalCategoryChip,
                    ]}
                    onPress={() => setCategory(item)}
                  >
                    <Text style={styles.modalCategoryIcon}>
                      {getCategoryIcon(item)}
                    </Text>

                    <Text
                      style={[
                        styles.modalCategoryText,
                        category === item && styles.activeModalCategoryText,
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <TouchableOpacity
                style={styles.saveButton}
                onPress={saveTransaction}
              >
                <Text style={styles.saveButtonText}>
                  {editingId ? "Update Transaction" : "Save Transaction"}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={profileModalVisible} transparent animationType="slide">
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 20 : 0}
        >
          <Pressable style={styles.modalBackdrop} onPress={closeProfileModal} />

          <View style={styles.profileModalContainer}>
            <View style={styles.modalHandle} />

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScrollContent}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Profile</Text>

                <TouchableOpacity onPress={closeProfileModal}>
                  <Text style={styles.closeText}>Close</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.profilePickerBox}>
                <TouchableOpacity
                  style={styles.profilePickerAvatar}
                  onPress={pickProfileImage}
                >
                  {tempProfileImage ? (
                    <Image
                      source={{ uri: tempProfileImage }}
                      style={styles.profilePickerImage}
                    />
                  ) : (
                    <Text style={styles.profilePickerInitial}>
                      {(tempProfileName.trim().charAt(0) || "₹").toUpperCase()}
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.changePhotoButton}
                  onPress={pickProfileImage}
                >
                  <Text style={styles.changePhotoButtonText}>
                    Choose Profile Picture
                  </Text>
                </TouchableOpacity>

                {tempProfileImage ? (
                  <TouchableOpacity
                    style={styles.removePhotoButton}
                    onPress={removeProfileImage}
                  >
                    <Text style={styles.removePhotoButtonText}>
                      Remove Photo
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              <TextInput
                placeholder="Your Name"
                placeholderTextColor="#9ca3af"
                value={tempProfileName}
                onChangeText={setTempProfileName}
                style={styles.input}
                returnKeyType="next"
              />

              <TextInput
                placeholder="Email"
                placeholderTextColor="#9ca3af"
                value={tempProfileEmail}
                onChangeText={setTempProfileEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                style={styles.input}
                returnKeyType="next"
              />

              <TextInput
                placeholder="Phone Number"
                placeholderTextColor="#9ca3af"
                value={tempProfilePhone}
                onChangeText={setTempProfilePhone}
                keyboardType="phone-pad"
                style={styles.input}
                returnKeyType="done"
              />

              <TouchableOpacity
                style={styles.saveButton}
                onPress={saveProfileDetails}
              >
                <Text style={styles.saveButtonText}>Save Profile</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  splashSafeArea: {
    flex: 1,
    backgroundColor: "#09090b",
  },

  splashContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },

  splashContent: {
    width: "100%",
    alignItems: "center",
  },

  splashLogoOuter: {
    width: 122,
    height: 122,
    borderRadius: 61,
    backgroundColor: "rgba(250, 204, 21, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(250, 204, 21, 0.22)",
    marginBottom: 24,
  },

  splashLogoInner: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#facc15",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#facc15",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 20,
    elevation: 8,
  },

  splashLogoText: {
    color: "#111827",
    fontSize: 46,
    fontWeight: "900",
  },

  splashTitle: {
    color: "#ffffff",
    fontSize: 34,
    fontWeight: "900",
    letterSpacing: 0.3,
  },

  splashSubtitle: {
    color: "#a1a1aa",
    fontSize: 15,
    fontWeight: "700",
    marginTop: 8,
    textAlign: "center",
  },

  splashStatsRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 30,
    marginBottom: 30,
  },

  splashMiniCard: {
    width: 118,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 20,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },

  splashMiniValue: {
    color: "#facc15",
    fontSize: 16,
    fontWeight: "900",
  },

  splashMiniLabel: {
    color: "#d4d4d8",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
  },

  splashProgressBox: {
    width: "82%",
    height: 10,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.12)",
    overflow: "hidden",
  },

  splashProgressFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: "#facc15",
  },

  splashLoadingText: {
    color: "#71717a",
    fontSize: 13,
    fontWeight: "800",
    marginTop: 14,
  },

  safeArea: {
    flex: 1,
    backgroundColor: "#f4f4f5",
  },

  mainContainer: {
    flex: 1,
    backgroundColor: "#f4f4f5",
  },

  mainScroll: {
    flex: 1,
    backgroundColor: "#f4f4f5",
  },

  scrollContent: {
    flexGrow: 1,
    backgroundColor: "#f4f4f5",
    paddingBottom: 170,
  },

  heroSection: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 28,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },

  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  headerTextBox: {
    flex: 1,
    paddingRight: 14,
  },

  greeting: {
    color: "#a1a1aa",
    fontSize: 14,
    fontWeight: "600",
  },

  appTitle: {
    color: "#ffffff",
    fontSize: 28,
    fontWeight: "900",
    marginTop: 4,
  },

  profileCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#facc15",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  profileCircleImage: {
    width: "100%",
    height: "100%",
  },

  profileText: {
    color: "#111827",
    fontSize: 22,
    fontWeight: "900",
  },

  monthSection: {
    marginTop: 24,
  },

  monthTitle: {
    color: "#d4d4d8",
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 10,
  },

  monthChip: {
    backgroundColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 999,
    marginRight: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },

  activeMonthChip: {
    backgroundColor: "#facc15",
  },

  monthChipText: {
    color: "#d4d4d8",
    fontSize: 13,
    fontWeight: "900",
  },

  activeMonthChipText: {
    color: "#111827",
  },

  balanceSection: {
    marginTop: 30,
  },

  balanceLabel: {
    color: "#d4d4d8",
    fontSize: 14,
    fontWeight: "600",
  },

  balanceAmount: {
    color: "#ffffff",
    fontSize: 44,
    fontWeight: "900",
    marginTop: 8,
  },

  balanceSubText: {
    color: "#a1a1aa",
    fontSize: 13,
    marginTop: 6,
  },

  statRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 24,
  },

  statCard: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },

  statLabel: {
    color: "#d4d4d8",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 8,
  },

  incomeAmount: {
    color: "#22c55e",
    fontSize: 20,
    fontWeight: "900",
  },

  expenseAmount: {
    color: "#ef4444",
    fontSize: 20,
    fontWeight: "900",
  },

  whiteSection: {
    padding: 20,
    backgroundColor: "#f4f4f5",
  },

  profileCard: {
    backgroundColor: "#ffffff",
    borderRadius: 24,
    padding: 16,
    marginTop: -8,
    marginBottom: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },

  profileCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },

  profileLargeAvatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: "#18181b",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
    overflow: "hidden",
  },

  profileLargeImage: {
    width: "100%",
    height: "100%",
  },

  profileLargeInitial: {
    color: "#facc15",
    fontSize: 24,
    fontWeight: "900",
  },

  profileInfoBox: {
    flex: 1,
  },

  profileName: {
    color: "#18181b",
    fontSize: 17,
    fontWeight: "900",
  },

  profileInfoText: {
    color: "#71717a",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3,
  },

  profileEditButton: {
    backgroundColor: "#18181b",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    marginLeft: 10,
  },

  profileEditButtonText: {
    color: "#facc15",
    fontSize: 13,
    fontWeight: "900",
  },

  analyticsCard: {
    backgroundColor: "#ffffff",
    borderRadius: 24,
    padding: 18,
    marginBottom: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },

  analyticsTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  insightTitle: {
    color: "#18181b",
    fontSize: 18,
    fontWeight: "900",
  },

  insightSubText: {
    color: "#71717a",
    fontSize: 13,
    marginTop: 4,
    maxWidth: 210,
  },

  scoreCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#18181b",
    alignItems: "center",
    justifyContent: "center",
  },

  scoreText: {
    color: "#facc15",
    fontSize: 16,
    fontWeight: "900",
  },

  analyticsGrid: {
    flexDirection: "row",
    gap: 12,
    marginTop: 18,
  },

  analyticsBox: {
    flex: 1,
    backgroundColor: "#f4f4f5",
    borderRadius: 18,
    padding: 14,
  },

  analyticsLabel: {
    color: "#71717a",
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 6,
  },

  analyticsValue: {
    color: "#18181b",
    fontSize: 16,
    fontWeight: "900",
  },

  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 18,
    marginBottom: 10,
  },

  progressLabel: {
    color: "#52525b",
    fontSize: 13,
    fontWeight: "900",
  },

  progressValue: {
    color: "#18181b",
    fontSize: 13,
    fontWeight: "900",
  },

  progressBarBackground: {
    height: 10,
    borderRadius: 999,
    backgroundColor: "#e4e4e7",
    overflow: "hidden",
  },

  progressBarFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: "#18181b",
  },

  breakdownCard: {
    backgroundColor: "#ffffff",
    borderRadius: 24,
    padding: 18,
    marginBottom: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },

  breakdownHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },

  breakdownTitle: {
    color: "#18181b",
    fontSize: 18,
    fontWeight: "900",
  },

  breakdownSubTitle: {
    color: "#71717a",
    fontSize: 13,
    marginTop: 4,
  },

  breakdownBadge: {
    backgroundColor: "#18181b",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },

  breakdownBadgeText: {
    color: "#facc15",
    fontSize: 13,
    fontWeight: "900",
  },

  breakdownEmptyBox: {
    backgroundColor: "#f4f4f5",
    borderRadius: 18,
    padding: 18,
    alignItems: "center",
  },

  breakdownEmptyText: {
    color: "#71717a",
    fontSize: 14,
    fontWeight: "700",
  },

  breakdownItem: {
    marginBottom: 16,
  },

  breakdownItemTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 9,
  },

  breakdownNameBox: {
    flexDirection: "row",
    alignItems: "center",
  },

  breakdownIcon: {
    fontSize: 20,
    marginRight: 9,
  },

  breakdownName: {
    color: "#18181b",
    fontSize: 15,
    fontWeight: "900",
  },

  breakdownAmountBox: {
    alignItems: "flex-end",
  },

  breakdownAmount: {
    color: "#18181b",
    fontSize: 14,
    fontWeight: "900",
  },

  breakdownPercent: {
    color: "#71717a",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 2,
  },

  breakdownBarBg: {
    height: 9,
    borderRadius: 999,
    backgroundColor: "#e4e4e7",
    overflow: "hidden",
  },

  breakdownBarFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: "#18181b",
  },

  searchBox: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    paddingHorizontal: 16,
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },

  searchIcon: {
    fontSize: 22,
    color: "#71717a",
    marginRight: 8,
  },

  searchInput: {
    flex: 1,
    color: "#18181b",
    fontSize: 15,
    fontWeight: "600",
  },

  sectionTitle: {
    color: "#18181b",
    fontSize: 20,
    fontWeight: "900",
    marginBottom: 14,
  },

  categoryScroll: {
    marginBottom: 22,
  },

  filterChip: {
    backgroundColor: "#ffffff",
    paddingHorizontal: 17,
    paddingVertical: 11,
    borderRadius: 999,
    marginRight: 10,
  },

  activeFilterChip: {
    backgroundColor: "#18181b",
  },

  filterChipText: {
    color: "#52525b",
    fontSize: 14,
    fontWeight: "800",
  },

  activeFilterChipText: {
    color: "#ffffff",
  },

  transactionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  transactionCount: {
    color: "#71717a",
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 14,
  },

  transactionList: {
    paddingBottom: 20,
  },

  transactionCard: {
    backgroundColor: "#ffffff",
    borderRadius: 22,
    padding: 15,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.04,
    shadowRadius: 16,
    elevation: 2,
  },

  transactionIconBox: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: "#f4f4f5",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },

  transactionEmoji: {
    fontSize: 23,
  },

  transactionContent: {
    flex: 1,
  },

  transactionTitle: {
    color: "#18181b",
    fontSize: 16,
    fontWeight: "900",
  },

  transactionMeta: {
    color: "#71717a",
    fontSize: 13,
    marginTop: 3,
    fontWeight: "600",
  },

  transactionNote: {
    color: "#a1a1aa",
    fontSize: 12,
    marginTop: 3,
  },

  transactionAmountBox: {
    alignItems: "flex-end",
    marginLeft: 8,
  },

  transactionAmount: {
    fontSize: 16,
    fontWeight: "900",
    marginBottom: 6,
  },

  incomeColor: {
    color: "#16a34a",
  },

  expenseColor: {
    color: "#dc2626",
  },

  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  editButton: {
    color: "#18181b",
    fontSize: 12,
    fontWeight: "900",
  },

  deleteButton: {
    color: "#a1a1aa",
    fontSize: 12,
    fontWeight: "800",
  },

  emptyCard: {
    backgroundColor: "#ffffff",
    borderRadius: 24,
    padding: 28,
    alignItems: "center",
  },

  emptyIcon: {
    fontSize: 38,
    marginBottom: 10,
  },

  emptyTitle: {
    color: "#18181b",
    fontSize: 18,
    fontWeight: "900",
  },

  emptyText: {
    color: "#71717a",
    textAlign: "center",
    fontSize: 14,
    marginTop: 6,
    lineHeight: 20,
  },

  floatingButton: {
    position: "absolute",
    right: 22,
    bottom: 28,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#18181b",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 8,
  },

  floatingButtonText: {
    color: "#facc15",
    fontSize: 38,
    fontWeight: "700",
    marginTop: -4,
  },

  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },

  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
  },

  modalContainer: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    maxHeight: "92%",
  },

  profileModalContainer: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    maxHeight: "90%",
  },

  modalScrollContent: {
    paddingBottom: 40,
  },

  modalHandle: {
    width: 44,
    height: 5,
    borderRadius: 10,
    backgroundColor: "#d4d4d8",
    alignSelf: "center",
    marginBottom: 18,
  },

  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },

  modalTitle: {
    color: "#18181b",
    fontSize: 24,
    fontWeight: "900",
  },

  closeText: {
    color: "#71717a",
    fontSize: 14,
    fontWeight: "800",
  },

  typeSelector: {
    flexDirection: "row",
    backgroundColor: "#f4f4f5",
    borderRadius: 18,
    padding: 5,
    marginBottom: 16,
  },

  typeOption: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: "center",
  },

  activeExpenseType: {
    backgroundColor: "#dc2626",
  },

  activeIncomeType: {
    backgroundColor: "#16a34a",
  },

  typeOptionText: {
    color: "#52525b",
    fontSize: 15,
    fontWeight: "900",
  },

  activeTypeText: {
    color: "#ffffff",
  },

  input: {
    backgroundColor: "#f4f4f5",
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 15,
    fontSize: 15,
    fontWeight: "700",
    color: "#18181b",
    marginBottom: 12,
  },

  inputLabel: {
    color: "#18181b",
    fontSize: 15,
    fontWeight: "900",
    marginTop: 4,
    marginBottom: 12,
  },

  modalCategoryChip: {
    backgroundColor: "#f4f4f5",
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginRight: 10,
    alignItems: "center",
    minWidth: 84,
    marginBottom: 18,
  },

  activeModalCategoryChip: {
    backgroundColor: "#18181b",
  },

  modalCategoryIcon: {
    fontSize: 22,
    marginBottom: 6,
  },

  modalCategoryText: {
    color: "#52525b",
    fontSize: 12,
    fontWeight: "900",
  },

  activeModalCategoryText: {
    color: "#ffffff",
  },

  profilePickerBox: {
    alignItems: "center",
    marginBottom: 18,
  },

  profilePickerAvatar: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: "#18181b",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginBottom: 14,
  },

  profilePickerImage: {
    width: "100%",
    height: "100%",
  },

  profilePickerInitial: {
    color: "#facc15",
    fontSize: 42,
    fontWeight: "900",
  },

  changePhotoButton: {
    backgroundColor: "#18181b",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
  },

  changePhotoButtonText: {
    color: "#facc15",
    fontSize: 13,
    fontWeight: "900",
  },

  removePhotoButton: {
    marginTop: 10,
  },

  removePhotoButtonText: {
    color: "#dc2626",
    fontSize: 13,
    fontWeight: "900",
  },

  saveButton: {
    backgroundColor: "#18181b",
    paddingVertical: 17,
    borderRadius: 20,
    alignItems: "center",
    marginTop: 4,
  },

  saveButtonText: {
    color: "#facc15",
    fontSize: 16,
    fontWeight: "900",
  },
});