import BackButton from "@/components/back-button"
import ButtonComponent from "@/components/button"
import HeaderComponent from "@/components/header"
import ImageUpload from "@/components/image-upload"
import ModalWrapper from "@/components/modal-wrapper"
import TextInputComponent from "@/components/text-input"
import Typo from "@/components/typo"
import { colors, radius, spacingX, spacingY } from "@/constants/theme"
import { useAuth } from "@/context/auth-context"
import { createOrUpdateWallet, deleteWallet } from "@/services/wallet-service"
import { WalletType } from "@/types"
import {
  LEGACY_CURRENCY_CODE,
  SUPPORTED_CURRENCY_CODES,
} from "@/utils/money"
import { scale, verticalScale } from "@/utils/styling"
import { useLocalSearchParams, useRouter } from "expo-router"
import * as Icons from "phosphor-react-native"
import React, { useEffect, useRef, useState } from "react"
import { Alert, ScrollView, StyleSheet, View } from "react-native"
import { Dropdown } from "react-native-element-dropdown"

const WalletModal = () => {
  const { user } = useAuth()
  const [wallet, setWalletData] = useState<WalletType>({
    name: "",
    image: null,
    currencyCode: LEGACY_CURRENCY_CODE,
  })

  const [loading, setLoading] = useState(false)
  const submitting = useRef(false)
  const router = useRouter()

  //retrieve data from wallte to update
  const oldWallet: {
    name: string
    image: string
    id: string
    currencyCode?: string
  } =
    useLocalSearchParams()

  useEffect(() => {
    if (oldWallet?.id) {
      setWalletData({
        name: oldWallet?.name || "",
        image: oldWallet?.image || null,
        currencyCode: oldWallet?.currencyCode || LEGACY_CURRENCY_CODE,
      })
    } else {
      setWalletData((current) => ({
        ...current,
        currencyCode: LEGACY_CURRENCY_CODE,
      }))
    }
  }, [
    oldWallet?.currencyCode,
    oldWallet?.id,
    oldWallet?.image,
    oldWallet?.name,
  ])

  //onsublmit function
  const onSubmit = async () => {
    let { name, image } = wallet
    // || !image
    if (!name.trim()) {
      Alert.alert("Wallet", "Please enter wallet name")
      return
    }
    if (!image) {
      image = require("@/public/images/splash-icon.png")
    }
    if (!user?.uid) {
      Alert.alert("Wallet", "Sign in before saving a wallet.")
      return
    }
    const data: WalletType = {
      name,
      image,
      uid: user?.uid,
      currencyCode: oldWallet?.id
        ? oldWallet.currencyCode || LEGACY_CURRENCY_CODE
        : wallet.currencyCode || LEGACY_CURRENCY_CODE,
    }

    if (oldWallet?.id) data.id = oldWallet?.id

    if (submitting.current) return
    submitting.current = true
    setLoading(true)
    try {
      const result = await createOrUpdateWallet(data)
      if (result.success) {
        router.back()
      } else {
        Alert.alert("Wallet", result.msg)
      }
    } finally {
      submitting.current = false
      setLoading(false)
    }
  }

  const OnDelete = async () => {
    if (!oldWallet?.id) return
    if (submitting.current) return
    submitting.current = true
    setLoading(true)
    try {
      const result = await deleteWallet(oldWallet?.id)
      if (result.success) {
        router.back()
        Alert.alert("Wallet", "Wallet deleted successfully")
      } else {
        Alert.alert("Wallet", result.msg)
      }
    } finally {
      submitting.current = false
      setLoading(false)
    }
  }

  //Function show delete alert for deleting wallet
  const showDeleteAlert = () => {
    Alert.alert(
      "Confirm",
      "Are you sure you want to delete this wallet? Wallets containing transactions cannot be deleted.",
      [
        { text: "Cancel", onPress: () => {}, style: "cancel" },
        {
          text: "Delete",
          onPress: () => OnDelete(),
          style: "destructive",
        },
      ],
    )
  }

  return (
    <ModalWrapper>
      <View style={styles.container}>
        <HeaderComponent
          title={oldWallet?.id ? "Edit Wallet" : "New Wallet"}
          leftIcon={<BackButton />}
          style={{ marginBottom: spacingY._10 }}
        />

        {/* //Form */}
        <ScrollView contentContainerStyle={styles.form}>
          {/* //inputContainer */}
          <View style={styles.inputContainer}>
            <Typo color={colors.neutral200}>Wallet Name</Typo>
            <TextInputComponent
              placeholder="Enter wallet name"
              value={wallet.name}
              onChangeText={(value: any) =>
                setWalletData({ ...wallet, name: value })
              }
            />
          </View>
          <View style={styles.inputContainer}>
            <Typo color={colors.neutral200}>Currency</Typo>
            {oldWallet?.id ? (
              <View style={styles.currencyDisplay}>
                <Typo color={colors.white}>
                  {wallet.currencyCode || LEGACY_CURRENCY_CODE}
                </Typo>
              </View>
            ) : (
              <Dropdown
                style={styles.currencyDropdown}
                activeColor={colors.neutral700}
                selectedTextStyle={styles.currencyText}
                placeholderStyle={styles.currencyText}
                iconStyle={styles.currencyIcon}
                itemTextStyle={styles.currencyText}
                itemContainerStyle={styles.currencyItem}
                containerStyle={styles.currencyList}
                data={SUPPORTED_CURRENCY_CODES.map((code) => ({
                  label: code,
                  value: code,
                }))}
                maxHeight={300}
                labelField="label"
                valueField="value"
                value={wallet.currencyCode || LEGACY_CURRENCY_CODE}
                onChange={(item) =>
                  setWalletData({ ...wallet, currencyCode: item.value })
                }
              />
            )}
          </View>
          <View style={styles.inputContainer}>
            <Typo color={colors.neutral200}>Choose an icon</Typo>
            {/* Image input */}
            <ImageUpload
              file={wallet.image}
              onSelect={(file: any) =>
                setWalletData({ ...wallet, image: file })
              }
              onClear={() => setWalletData({ ...wallet, image: null })}
              placeholder="Add an image"
            />
          </View>
        </ScrollView>
      </View>
      {/* //footer area*/}
      <View style={styles.footer}>
        {oldWallet?.id && !loading && (
          <ButtonComponent
            onPress={showDeleteAlert}
            style={{
              backgroundColor: colors.rose,
              paddingHorizontal: spacingX._15,
            }}
          >
            <Icons.Trash
              color={colors.white}
              size={verticalScale(24)}
              weight="bold"
            />
          </ButtonComponent>
        )}
        <ButtonComponent
          onPress={onSubmit}
          loading={loading}
          style={{ flex: 1 }}
        >
          <Typo color={colors.white} fontWeight="800">
            {oldWallet?.id ? "Update Wallet" : "Add Wallet"}
          </Typo>
        </ButtonComponent>
      </View>
    </ModalWrapper>
  )
}

export default WalletModal

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: spacingY._20,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacingX._20,
    gap: scale(12),
    paddingTop: spacingX._15,
    borderTopColor: colors.neutral700,
    marginBottom: spacingX._5,
    borderTopWidth: 1,
  },
  form: {
    gap: spacingY._30,
    marginTop: spacingY._15,
  },
  avatarContainer: {
    position: "relative",
    alignSelf: "center",
  },
  avatar: {
    alignSelf: "center",
    backgroundColor: colors.neutral350,
    height: verticalScale(135),
    width: verticalScale(135),
    borderRadius: 200,
    borderWidth: 1,
    borderColor: colors.neutral500,
  },
  editIcon: {
    position: "absolute",
    bottom: spacingY._5,
    right: spacingY._7,
    backgroundColor: colors.neutral100,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    padding: spacingY._7,
    borderRadius: 50,
    elevation: 4,
  },
  inputContainer: {
    gap: spacingY._10,
  },
  currencyDropdown: {
    height: verticalScale(54),
    borderWidth: 1,
    borderColor: colors.neutral350,
    paddingHorizontal: spacingX._15,
    borderRadius: radius._15,
  },
  currencyDisplay: {
    height: verticalScale(54),
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.neutral350,
    paddingHorizontal: spacingX._15,
    borderRadius: radius._15,
  },
  currencyText: {
    color: colors.white,
    fontSize: verticalScale(14),
  },
  currencyIcon: {
    tintColor: colors.neutral350,
  },
  currencyList: {
    backgroundColor: colors.neutral900,
    borderRadius: radius._15,
    borderColor: colors.neutral500,
  },
  currencyItem: {
    borderRadius: radius._15,
  },
})
