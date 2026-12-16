import { firestore } from "@/config/firebase";
import { auth } from "@/config/firebase";
import { doc, updateDoc } from "firebase/firestore";
import { UserDataType } from "../types";
import { ResponseType } from "../types";
import { uploadFileToCloudinary } from "./images-service";
import { ensureUserProfile } from "./user-profile";

export const updateUser = async (
  uid: string,
  updatedData: UserDataType
): Promise<ResponseType> => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser || currentUser.uid !== uid) {
      throw new Error("You do not have permission to change this profile.");
    }
    await ensureUserProfile(firestore, {
      uid,
      email: currentUser.email,
      name: currentUser.displayName,
      image: null,
    });

    const data = { ...updatedData };
    if (data.image && data.image?.uri) {
      const imageUploadRes = await uploadFileToCloudinary(
        data.image,
        "expense-tracker-users"
      );
      if (!imageUploadRes.success) {
        return {
          success: false,
          msg: imageUploadRes.msg || "Failed to upload image.",
        };
      }
      data.image = imageUploadRes.data;
    }
    const docRef = doc(firestore, "users", uid);
    await updateDoc(docRef, data);
    return { success: true, msg: "Updated Successfully" };
  } catch (error) {
    return {
      success: false,
      msg:
        error instanceof Error
          ? error.message
          : "Could not update the user profile.",
    };
  }
};
