import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { LoginAccountDto } from './dto/login-account.dto';
import { CreateAccountDto } from './dto/create-account.dto';
import { DatabaseService } from 'src/database/database.service';
import * as admin from 'firebase-admin';
import { FirebaseService } from 'src/firebase/firebase.service';
import {
  AuthError,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  UserCredential,
} from 'firebase/auth';
import { AuthenticatedUser } from './types/authenticated-user.type';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AccountsService {
  constructor(
    private readonly databaseService: DatabaseService,
    private firebaseService: FirebaseService,
  ) {}

  async validateUser(token: string): Promise<AuthenticatedUser> {
    try {
      const firebaseApp = this.firebaseService.getAdmin();
      const decodedToken = await firebaseApp.auth().verifyIdToken(token, true);
      return { uid: decodedToken.uid, email: decodedToken.email, token };
    } catch (error) {
      throw new UnauthorizedException('Invalid token');
    }
  }

  async create(createAccountDto: CreateAccountDto) {
    const username = createAccountDto.username; //username
    const email = createAccountDto.email; // email
    const pword = createAccountDto.password; // password
    const accountType = 'A'; // account type

    // validate email address
    const regex =
      /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

    if (
      email === '' ||
      email === undefined ||
      email === null ||
      !regex.test(String(email).toLowerCase())
    ) {
      throw new BadRequestException('Please enter a valid email');
    }

    const emailExists = await this.databaseService.accounts.findUnique({
      where: {
        email,
      },
    });

    if (emailExists) {
      throw new BadRequestException('Email already exists.');
    }

    // validate username
    if (
      username === '' ||
      username === null ||
      username === undefined ||
      username.length < 2
    ) {
      throw new BadRequestException('Please enter a valid username');
    }

    const usernameExists = await this.databaseService.accounts.findUnique({
      where: {
        email,
        username,
      },
    });

    if (usernameExists) {
      throw new BadRequestException('Username already exists.');
    }

    // validate password
    if (pword === undefined || pword === null || pword.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters');
    }

    const hashedPassword = await bcrypt.hash(pword, 10); // hash password

    try {
      const userCredential: UserCredential =
        await createUserWithEmailAndPassword(
          this.firebaseService.auth,
          email,
          pword,
        );

      if (userCredential) {
        const createUser = await this.databaseService.accounts.create({
          data: {
            email,
            accountType,
            password: hashedPassword,
            username,
          },
        });

        const { password, ...userData } = createUser;
        void password;

        const { uid, refreshToken } = userCredential.user;
        const { token, expirationTime } =
          await userCredential.user.getIdTokenResult();

        return {
          statusCode: 201,
          userCredentials: {
            ...userData,
            uid,
            refreshToken,
            token,
            expirationTime,
          },
          message: 'Account created successfully',
        };
      }
    } catch (error) {
      const firebaseAuthError = error as AuthError;

      if (firebaseAuthError.code === 'auth/email-already-in-use') {
        throw new HttpException('Email already exists.', HttpStatus.CONFLICT);
      }

      throw new BadRequestException(
        'Your request could not be processed, please try again later',
      );
    }
  }

  async login(loginAccountDto: LoginAccountDto) {
    const email = loginAccountDto.email; // email
    const pword = loginAccountDto.password; // password
    try {
      // validate email address
      const regex =
        /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

      if (
        email === '' ||
        email === undefined ||
        email === null ||
        !regex.test(String(email).toLowerCase())
      ) {
        throw new BadRequestException('Please enter a valid email');
      }

      const userData = await this.databaseService.accounts.findFirst({
        // find user data by email
        where: {
          email,
        },
      });

      if (!userData) {
        throw new UnauthorizedException('Email or password incorrect.');
      }

      // validate password
      if (pword === undefined || pword === null || pword.length < 8) {
        throw new BadRequestException('Password must be at least 8 characters');
      }

      const userCredential: UserCredential = await signInWithEmailAndPassword(
        this.firebaseService.auth,
        email,
        pword,
      );

      if (userCredential) {
        const isMatch = await bcrypt.compare(pword, userData.password); // check if passwords match
        if (!isMatch) {
          throw new UnauthorizedException('Email or password incorrect.');
        }

        const { password, ...user } = userData;
        void password;

        const { uid, refreshToken } = userCredential.user;
        const { token, expirationTime } =
          await userCredential.user.getIdTokenResult();

        return {
          statusCode: 202,
          userCredentials: {
            ...user,
            uid,
            refreshToken,
            token,
            expirationTime,
          },
          message: 'Login successful',
        };
      }
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      const firebaseAuthError = error as AuthError;

      if (firebaseAuthError.code === 'auth/wrong-password') {
        throw new UnauthorizedException('Email or password incorrect.');
      }

      if (firebaseAuthError.code === 'auth/user-not-found') {
        throw new UnauthorizedException('Email or password incorrect.');
      }

      throw new BadRequestException(
        'Your request could not be processed, please try again later',
      );
    }
  }

  async logout(userData: AuthenticatedUser) {
    try {
      await admin.auth().revokeRefreshTokens(userData.uid);

      return { statusCode: 200, messages: 'LogOut Successfull' };
    } catch (error) {
      throw new BadRequestException('Something went wrong');
    }
  }

  async findOne(email: string) {
    return await this.databaseService.accounts.findFirst({
      // find user data by email
      where: {
        email,
      },
    });
  }

  async remove(id: number) {
    return await this.databaseService.accounts.delete({ where: { id } });
  }
}
